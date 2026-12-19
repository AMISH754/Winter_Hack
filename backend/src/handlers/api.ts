import crypto from 'node:crypto';
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  TransactWriteCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { runAdvisoryAgent } from '../agents/advisor.js';
import {
  AuthError,
  authenticateRequest,
  hashPassword,
  requireRole,
  signLocalJwt,
  verifyPassword,
} from '../lib/auth.js';
import { config } from '../lib/config.js';
import { buildAuditItem, ddb, s3, writeAuditLog } from '../lib/db.js';
import { selectBestInventoryMatch } from '../lib/matching.js';
import type {
  AuthUser,
  CentreRecord,
  HttpApiEvent,
  HttpApiResponse,
  InventoryRecord,
  PickupTaskRecord,
  SupplyRequestRecord,
  UserRecord,
} from '../lib/types.js';
import {
  addInventorySchema,
  adminUpdateUserSchema,
  approveAllocationSchema,
  assistantQuerySchema,
  createRequestSchema,
  discrepancySchema,
  loginSchema,
  progressTaskSchema,
  proofUrlSchema,
  registerSchema,
  resetConfirmSchema,
  resetRequestSchema,
  updateInventorySchema,
  verifyEmailSchema,
} from '../lib/validation.js';

function corsHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': config.allowedOrigin,
    'Access-Control-Allow-Headers': 'Authorization,Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  };
}

function json(statusCode: number, payload: unknown): HttpApiResponse {
  return {
    statusCode,
    headers: corsHeaders(),
    body: JSON.stringify(payload),
  };
}

function ok(data: unknown, statusCode = 200): HttpApiResponse {
  return json(statusCode, { ok: true, data });
}

function fail(statusCode: number, code: string, error: string, details?: unknown): HttpApiResponse {
  return json(statusCode, { ok: false, code, error, ...(details ? { details } : {}) });
}

function parseBody(event: HttpApiEvent): unknown {
  if (!event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch {
    throw new AuthError(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }
}

function sanitizeUser(u: UserRecord) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    orgId: u.orgId,
    location: u.location,
    status: u.status,
    verified: u.verified,
    createdAt: u.createdAt,
  };
}

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function isConditionalFailure(err: unknown): boolean {
  const name = (err as { name?: string })?.name;
  return name === 'ConditionalCheckFailedException' || name === 'TransactionCanceledException';
}

async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const normalized = email.trim().toLowerCase();
  const res = await ddb.send(
    new QueryCommand({
      TableName: config.tableName,
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: { ':pk': `USER_EMAIL#${normalized}` },
      Limit: 1,
    })
  );
  return (res.Items?.[0] as UserRecord | undefined) || null;
}

async function getCentreById(centreId: string): Promise<CentreRecord | null> {
  const res = await ddb.send(
    new GetCommand({
      TableName: config.tableName,
      Key: { PK: `CENTRE#${centreId}`, SK: 'META' },
    })
  );
  return (res.Item as CentreRecord | undefined) || null;
}

async function getRequestById(requestId: string): Promise<SupplyRequestRecord | null> {
  // Query GSI1 or scan small dev table by id attribute (direct lookup via PK prefix when shelterId unknown)
  const res = await ddb.send(
    new ScanCommand({
      TableName: config.tableName,
      FilterExpression: 'entityType = :t AND id = :id',
      ExpressionAttributeValues: { ':t': 'REQUEST', ':id': requestId },
    })
  );
  return (res.Items?.[0] as SupplyRequestRecord | undefined) || null;
}

async function getAllEntities<T>(entityType: string): Promise<T[]> {
  const res = await ddb.send(
    new ScanCommand({
      TableName: config.tableName,
      FilterExpression: 'entityType = :t',
      ExpressionAttributeValues: { ':t': entityType },
    })
  );
  return (res.Items || []) as T[];
}

export async function handler(event: HttpApiEvent): Promise<HttpApiResponse> {
  const method = (event.requestContext.http.method || 'GET').toUpperCase();
  const path = event.rawPath || event.requestContext.http.path || '/';

  if (method === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders(), body: '' };
  }

  console.log(JSON.stringify({ level: 'INFO', method, path, authMode: config.authMode }));

  try {
    // Public health check
    if (method === 'GET' && path === '/health') {
      return ok({ status: 'healthy', authMode: config.authMode, region: config.region });
    }

    // =========================================================
    // LOCAL-MODE AUTH ENDPOINTS (Cognito replaces these in AWS)
    // =========================================================
    if (path.startsWith('/auth/') && path !== '/auth/me' && path !== '/auth/logout') {
      if (config.authMode === 'cognito') {
        return fail(400, 'USE_COGNITO', 'In AWS mode, authentication is handled directly by Amazon Cognito.');
      }

      if (method === 'POST' && path === '/auth/register') {
        const parsed = registerSchema.safeParse(parseBody(event));
        if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid registration input.', parsed.error.flatten());
        const email = parsed.data.email.toLowerCase();
        const existing = await findUserByEmail(email);
        if (existing) return fail(409, 'EMAIL_EXISTS', 'An account with this email already exists.');

        const id = `USR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const orgId =
          parsed.data.role === 'centre'
            ? `CTR-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
            : parsed.data.role === 'shelter'
              ? `SHL-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
              : id;
        const ts = nowStamp();
        const verifyCode = String(crypto.randomInt(100000, 999999));

        const userItem: UserRecord = {
          PK: `USER#${id}`,
          SK: 'PROFILE',
          GSI1PK: `USER_EMAIL#${email}`,
          GSI1SK: `USER#${id}`,
          entityType: 'USER',
          id,
          email,
          name: parsed.data.name,
          role: parsed.data.role,
          orgId,
          location: parsed.data.location,
          status: 'Active',
          verified: false,
          passwordHash: hashPassword(parsed.data.password),
          tokenVersion: 1,
          createdAt: ts,
          updatedAt: ts,
        };

        await ddb.send(
          new TransactWriteCommand({
            TransactItems: [
              {
                Put: {
                  TableName: config.tableName,
                  Item: userItem,
                  ConditionExpression: 'attribute_not_exists(PK)',
                },
              },
              {
                Put: {
                  TableName: config.tableName,
                  Item: {
                    PK: `VERIFY#${email}`,
                    SK: 'CODE',
                    codeHash: hashPassword(verifyCode),
                    ttl: Math.floor(Date.now() / 1000) + 900,
                  },
                },
              },
              {
                Put: {
                  TableName: config.tableName,
                  Item: buildAuditItem(userItem.name, userItem.role, 'POST /auth/register', `Registered account (${userItem.role}) pending email verification`),
                },
              },
            ],
          })
        );

        // If donor centre, create centre metadata record owned by this user.
        if (userItem.role === 'centre') {
          await ddb.send(
            new PutCommand({
              TableName: config.tableName,
              Item: {
                PK: `CENTRE#${orgId}`,
                SK: 'META',
                entityType: 'CENTRE',
                id: orgId,
                name: userItem.name,
                address: userItem.location,
                coords: { lat: 23.3441, lng: 85.3096 },
                contact: 'N/A',
                status: 'Active',
              },
            })
          );
        }

        // Only returned in local dev mode so developers/tests can verify email without SES.
        return ok(
          {
            user: sanitizeUser(userItem),
            message: 'Verification code generated (local dev mode).',
            devVerificationCode: verifyCode,
          },
          201
        );
      }

      if (method === 'POST' && path === '/auth/verify-email') {
        const parsed = verifyEmailSchema.safeParse(parseBody(event));
        if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid verification input.', parsed.error.flatten());
        const email = parsed.data.email.toLowerCase();
        const user = await findUserByEmail(email);
        if (!user) return fail(404, 'USER_NOT_FOUND', 'No account found for this email.');

        const codeRes = await ddb.send(
          new GetCommand({ TableName: config.tableName, Key: { PK: `VERIFY#${email}`, SK: 'CODE' } })
        );
        const codeItem = codeRes.Item as { codeHash?: string; ttl?: number } | undefined;
        if (!codeItem?.codeHash || (codeItem.ttl && codeItem.ttl < Math.floor(Date.now() / 1000))) {
          return fail(400, 'CODE_EXPIRED', 'Verification code is missing or expired.');
        }
        if (!verifyPassword(parsed.data.code, codeItem.codeHash)) {
          return fail(400, 'INVALID_CODE', 'Invalid verification code.');
        }

        await ddb.send(
          new UpdateCommand({
            TableName: config.tableName,
            Key: { PK: user.PK, SK: 'PROFILE' },
            UpdateExpression: 'SET verified = :v, updatedAt = :ts',
            ExpressionAttributeValues: { ':v': true, ':ts': nowStamp() },
          })
        );
        await ddb.send(new DeleteCommand({ TableName: config.tableName, Key: { PK: `VERIFY#${email}`, SK: 'CODE' } }));
        await writeAuditLog(user.name, user.role, 'POST /auth/verify-email', `Verified email for ${user.id}`);

        return ok({ verified: true, email });
      }

      if (method === 'POST' && path === '/auth/login') {
        const parsed = loginSchema.safeParse(parseBody(event));
        if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid login input.', parsed.error.flatten());
        const user = await findUserByEmail(parsed.data.email);
        if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
          return fail(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
        }
        if (user.status === 'Suspended') {
          return fail(403, 'ACCOUNT_SUSPENDED', 'Account is suspended.');
        }
        if (!user.verified) {
          return fail(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email address before signing in.');
        }
        const tokenData = signLocalJwt({
          sub: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          orgId: user.orgId,
          tv: user.tokenVersion,
        });
        await writeAuditLog(user.name, user.role, 'POST /auth/login', `Authenticated session issued for ${user.id}`);
        return ok({
          token: tokenData.token,
          expiresIn: tokenData.expiresIn,
          exp: tokenData.exp,
          user: sanitizeUser(user),
        });
      }

      if (method === 'POST' && path === '/auth/password-reset/request') {
        const parsed = resetRequestSchema.safeParse(parseBody(event));
        if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid email.', parsed.error.flatten());
        const email = parsed.data.email.toLowerCase();
        const user = await findUserByEmail(email);
        // Prevent account enumeration while still allowing local dev tests to proceed.
        if (!user) {
          return ok({ message: 'If the email exists, a reset code was issued.' });
        }
        const resetCode = String(crypto.randomInt(100000, 999999));
        await ddb.send(
          new PutCommand({
            TableName: config.tableName,
            Item: {
              PK: `RESET#${email}`,
              SK: 'CODE',
              codeHash: hashPassword(resetCode),
              ttl: Math.floor(Date.now() / 1000) + 900,
            },
          })
        );
        await writeAuditLog(user.name, user.role, 'POST /auth/password-reset/request', 'Issued password reset code');
        return ok({
          message: 'If the email exists, a reset code was issued.',
          devResetCode: resetCode,
        });
      }

      if (method === 'POST' && path === '/auth/password-reset/confirm') {
        const parsed = resetConfirmSchema.safeParse(parseBody(event));
        if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid password reset payload.', parsed.error.flatten());
        const email = parsed.data.email.toLowerCase();
        const user = await findUserByEmail(email);
        if (!user) return fail(400, 'INVALID_CODE', 'Invalid reset code or email.');
        const codeRes = await ddb.send(
          new GetCommand({ TableName: config.tableName, Key: { PK: `RESET#${email}`, SK: 'CODE' } })
        );
        const codeItem = codeRes.Item as { codeHash?: string; ttl?: number } | undefined;
        if (!codeItem?.codeHash || (codeItem.ttl && codeItem.ttl < Math.floor(Date.now() / 1000))) {
          return fail(400, 'CODE_EXPIRED', 'Reset code expired or missing.');
        }
        if (!verifyPassword(parsed.data.code, codeItem.codeHash)) {
          return fail(400, 'INVALID_CODE', 'Invalid reset code.');
        }
        await ddb.send(
          new UpdateCommand({
            TableName: config.tableName,
            Key: { PK: user.PK, SK: 'PROFILE' },
            UpdateExpression: 'SET passwordHash = :pw, tokenVersion = tokenVersion + :one, updatedAt = :ts',
            ExpressionAttributeValues: {
              ':pw': hashPassword(parsed.data.newPassword),
              ':one': 1,
              ':ts': nowStamp(),
            },
          })
        );
        await ddb.send(new DeleteCommand({ TableName: config.tableName, Key: { PK: `RESET#${email}`, SK: 'CODE' } }));
        await writeAuditLog(user.name, user.role, 'POST /auth/password-reset/confirm', 'Password updated and prior sessions invalidated');
        return ok({ reset: true });
      }
    }

    // =========================================================
    // ALL ROUTES BELOW REQUIRE AUTHENTICATION
    // =========================================================
    const user: AuthUser = await authenticateRequest(event);

    if (method === 'GET' && path === '/auth/me') {
      return ok({ user });
    }

    if (method === 'POST' && path === '/auth/logout') {
      await ddb.send(
        new UpdateCommand({
          TableName: config.tableName,
          Key: { PK: `USER#${user.sub}`, SK: 'PROFILE' },
          UpdateExpression: 'SET tokenVersion = if_not_exists(tokenVersion, :one) + :one, updatedAt = :ts',
          ExpressionAttributeValues: { ':one': 1, ':ts': nowStamp() },
        })
      );
      await writeAuditLog(user.name, user.role, 'POST /auth/logout', `Revoked active sessions for ${user.sub}`);
      return ok({ loggedOut: true });
    }

    // Centres Directory
    if (method === 'GET' && path === '/centres') {
      const centres = await getAllEntities<CentreRecord>('CENTRE');
      return ok(centres);
    }

    // =========================================================
    // INVENTORY (Donation Centre & Admin)
    // =========================================================
    if (method === 'GET' && path === '/inventory') {
      const items = await getAllEntities<InventoryRecord>('INVENTORY');
      // Centre users manage their own inventory; Admins view all; Shelters/Volunteers cannot mutate.
      if (user.role === 'centre') {
        return ok(items.filter((i) => i.centreId === user.orgId || i.ownerUserId === user.sub));
      }
      if (user.role === 'admin') {
        return ok(items);
      }
      // Shelters get non-sensitive availability summary only.
      return ok(
        items.map((i) => ({
          id: i.id,
          centreId: i.centreId,
          centreName: i.centreName,
          category: i.category,
          available: i.available,
          condition: i.condition,
        }))
      );
    }

    if (method === 'POST' && path === '/inventory') {
      requireRole(user, ['centre', 'admin']);
      const parsed = addInventorySchema.safeParse(parseBody(event));
      if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid inventory input.', parsed.error.flatten());

      const centreId = user.role === 'admin' && parsed.data.centreId ? parsed.data.centreId : user.orgId;
      const centre = await getCentreById(centreId);
      const centreName = centre?.name || user.name;
      const id = `INV-${crypto.randomInt(300, 9999)}`;
      const ts = nowStamp();

      const item: InventoryRecord = {
        PK: `CENTRE#${centreId}`,
        SK: `INV#${id}`,
        GSI1PK: `CAT#${parsed.data.category}`,
        GSI1SK: `INV#${id}`,
        entityType: 'INVENTORY',
        id,
        centreId,
        centreName,
        ownerUserId: user.sub,
        category: parsed.data.category,
        description: parsed.data.description || `Verified winter ${parsed.data.category.toLowerCase()} batch`,
        total: parsed.data.quantity,
        available: parsed.data.quantity,
        reserved: 0,
        distributed: 0,
        condition: parsed.data.condition,
        updatedAt: ts,
      };

      await ddb.send(
        new TransactWriteCommand({
          TransactItems: [
            { Put: { TableName: config.tableName, Item: item, ConditionExpression: 'attribute_not_exists(PK)' } },
            {
              Put: {
                TableName: config.tableName,
                Item: buildAuditItem(user.name, user.role, 'POST /inventory', `Added ${item.total} ${item.category} (${item.condition}) at ${centreId}`),
              },
            },
          ],
        })
      );
      return ok(item, 201);
    }

    const updateInvMatch = path.match(/^\/inventory\/([^/]+)$/);
    if (method === 'PUT' && updateInvMatch) {
      requireRole(user, ['centre', 'admin']);
      const inventoryId = decodeURIComponent(updateInvMatch[1]);
      const parsed = updateInventorySchema.safeParse(parseBody(event));
      if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid inventory update payload.', parsed.error.flatten());

      const scanRes = await ddb.send(
        new ScanCommand({
          TableName: config.tableName,
          FilterExpression: 'entityType = :t AND id = :id',
          ExpressionAttributeValues: { ':t': 'INVENTORY', ':id': inventoryId },
        })
      );
      const existing = scanRes.Items?.[0] as InventoryRecord | undefined;
      if (!existing) return fail(404, 'INVENTORY_NOT_FOUND', `Inventory item ${inventoryId} not found.`);
      if (user.role === 'centre' && existing.centreId !== user.orgId && existing.ownerUserId !== user.sub) {
        return fail(403, 'FORBIDDEN', 'You can only update inventory belonging to your own donation centre.');
      }

      const nextAvailable = parsed.data.available;
      const nextTotal = nextAvailable + existing.reserved + existing.distributed;
      const nextCondition = parsed.data.condition || existing.condition;
      const nextDescription = parsed.data.description !== undefined ? parsed.data.description : existing.description;
      const ts = nowStamp();

      await ddb.send(
        new UpdateCommand({
          TableName: config.tableName,
          Key: { PK: existing.PK, SK: existing.SK },
          UpdateExpression: 'SET available = :avail, #total = :total, #cond = :cond, description = :desc, updatedAt = :ts',
          ExpressionAttributeNames: { '#total': 'total', '#cond': 'condition' },
          ExpressionAttributeValues: {
            ':avail': nextAvailable,
            ':total': nextTotal,
            ':cond': nextCondition,
            ':desc': nextDescription,
            ':ts': ts,
          },
        })
      );
      await writeAuditLog(
        user.name,
        user.role,
        `PUT /inventory/${inventoryId}`,
        `Updated available stock from ${existing.available} to ${nextAvailable} (${existing.category})`
      );
      return ok({ ...existing, available: nextAvailable, total: nextTotal, condition: nextCondition, description: nextDescription, updatedAt: ts });
    }

    // =========================================================
    // SHELTER SUPPLY REQUESTS
    // =========================================================
    if (method === 'GET' && path === '/requests') {
      requireRole(user, ['shelter', 'centre', 'admin']);
      const all = await getAllEntities<SupplyRequestRecord>('REQUEST');
      if (user.role === 'shelter') {
        // Strict tenant isolation: shelters ONLY see their own requests.
        return ok(all.filter((r) => r.shelterId === user.orgId || r.ownerUserId === user.sub));
      }
      if (user.role === 'centre') {
        return ok(
          all.filter((r) => r.status === 'Pending' || r.matchedCentreId === user.orgId)
        );
      }
      return ok(all);
    }

    if (method === 'POST' && path === '/requests') {
      requireRole(user, ['shelter', 'admin']);
      const parsed = createRequestSchema.safeParse(parseBody(event));
      if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid request input.', parsed.error.flatten());

      const id = `REQ-${crypto.randomInt(600, 9999)}`;
      const ts = nowStamp();
      const reqItem: SupplyRequestRecord = {
        PK: `SHELTER#${user.orgId}`,
        SK: `REQ#${id}`,
        GSI1PK: 'REQ_STATUS#Pending',
        GSI1SK: `REQ#${id}`,
        entityType: 'REQUEST',
        id,
        shelterId: user.orgId,
        shelterName: parsed.data.shelterName || user.name,
        ownerUserId: user.sub,
        location: parsed.data.location,
        distanceKm: parsed.data.distanceKm,
        peopleServed: parsed.data.peopleServed,
        category: parsed.data.category,
        quantity: parsed.data.quantity,
        priority: parsed.data.priority,
        requiredBy: parsed.data.requiredBy,
        notes: parsed.data.notes || 'Urgent winter relief supply.',
        status: 'Pending',
        matchedCentreId: null,
        matchedCentreName: null,
        matchedInventoryId: null,
        createdAt: ts,
        updatedAt: ts,
      };

      await ddb.send(
        new TransactWriteCommand({
          TransactItems: [
            { Put: { TableName: config.tableName, Item: reqItem, ConditionExpression: 'attribute_not_exists(PK)' } },
            {
              Put: {
                TableName: config.tableName,
                Item: buildAuditItem(user.name, user.role, 'POST /requests', `Created ${id} (${reqItem.quantity} ${reqItem.category}, ${reqItem.priority})`),
              },
            },
          ],
        })
      );
      return ok(reqItem, 201);
    }

    // =========================================================
    // ALLOCATIONS (Atomic TransactWrite Reservation)
    // =========================================================
    const approveMatch = path.match(/^\/allocations\/([^/]+)\/approve$/);
    if (method === 'POST' && approveMatch) {
      requireRole(user, ['centre', 'admin']);
      const requestId = decodeURIComponent(approveMatch[1]);
      const parsed = approveAllocationSchema.safeParse(parseBody(event));
      if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid approval payload.', parsed.error.flatten());

      const req = await getRequestById(requestId);
      if (!req) return fail(404, 'REQUEST_NOT_FOUND', `Request ${requestId} not found.`);
      if (req.status !== 'Pending') {
        return fail(409, 'REQUEST_NOT_PENDING', `Request ${requestId} is already ${req.status}.`);
      }

      // Query inventory for matching category via GSI1.
      const invRes = await ddb.send(
        new QueryCommand({
          TableName: config.tableName,
          IndexName: 'GSI1',
          KeyConditionExpression: 'GSI1PK = :cat',
          ExpressionAttributeValues: { ':cat': `CAT#${req.category}` },
        })
      );
      let invItems = (invRes.Items || []) as InventoryRecord[];
      if (user.role === 'centre') {
        invItems = invItems.filter((i) => i.centreId === user.orgId || i.ownerUserId === user.sub);
      }
      if (parsed.data?.inventoryId) {
        invItems = invItems.filter((i) => i.id === parsed.data?.inventoryId);
      }

      const best = selectBestInventoryMatch(req, invItems);
      if (!best || !best.canFullyCover) {
        await writeAuditLog(
          user.name,
          user.role,
          'TransactWriteItems',
          `Reservation rejected for ${req.id}: insufficient stock for ${req.quantity} ${req.category}`,
          'CONFLICT'
        );
        return fail(
          409,
          'INSUFFICIENT_STOCK',
          `No matching batch at your centre can fully cover ${req.quantity} ${req.category}.`
        );
      }

      const centre = await getCentreById(best.item.centreId);
      const taskId = `PK-${crypto.randomInt(300, 9999)}`;
      const ts = nowStamp();
      const taskItem: PickupTaskRecord = {
        PK: `TASK#${taskId}`,
        SK: 'META',
        GSI1PK: 'TASK_STATUS#Available',
        GSI1SK: `TASK#${taskId}`,
        entityType: 'TASK',
        id: taskId,
        requestId: req.id,
        centreId: best.item.centreId,
        centreName: best.item.centreName,
        shelterId: req.shelterId,
        shelterName: req.shelterName,
        pickupAddress: centre?.address || best.item.centreName,
        deliveryAddress: req.location,
        distanceKm: req.distanceKm,
        category: req.category,
        quantity: req.quantity,
        priority: req.priority,
        status: 'Available',
        assignedVolunteerId: null,
        assignedVolunteer: null,
        photoProof: false,
        createdAt: ts,
        updatedAt: ts,
      };

      try {
        await ddb.send(
          new TransactWriteCommand({
            TransactItems: [
              {
                Update: {
                  TableName: config.tableName,
                  Key: { PK: best.item.PK, SK: best.item.SK },
                  UpdateExpression: 'SET available = available - :qty, reserved = reserved + :qty, updatedAt = :ts',
                  ConditionExpression: 'attribute_exists(PK) AND available >= :qty',
                  ExpressionAttributeValues: { ':qty': req.quantity, ':ts': ts },
                },
              },
              {
                Update: {
                  TableName: config.tableName,
                  Key: { PK: req.PK, SK: req.SK },
                  UpdateExpression:
                    'SET #status = :resv, GSI1PK = :g1, matchedCentreId = :cid, matchedCentreName = :cname, matchedInventoryId = :iid, updatedAt = :ts',
                  ConditionExpression: 'attribute_exists(PK) AND #status = :pending',
                  ExpressionAttributeNames: { '#status': 'status' },
                  ExpressionAttributeValues: {
                    ':resv': 'Reserved',
                    ':g1': 'REQ_STATUS#Reserved',
                    ':pending': 'Pending',
                    ':cid': best.item.centreId,
                    ':cname': best.item.centreName,
                    ':iid': best.item.id,
                    ':ts': ts,
                  },
                },
              },
              {
                Put: {
                  TableName: config.tableName,
                  Item: taskItem,
                  ConditionExpression: 'attribute_not_exists(PK)',
                },
              },
              {
                Put: {
                  TableName: config.tableName,
                  Item: buildAuditItem(
                    user.name,
                    user.role,
                    'POST /allocations/approve',
                    `Reserved ${req.quantity} ${req.category} from ${best.item.id} for ${req.id} -> Created ${taskId}`
                  ),
                },
              },
            ],
          })
        );
      } catch (err) {
        if (isConditionalFailure(err)) {
          return fail(409, 'ALLOCATION_CONFLICT', 'Inventory or request state changed concurrently. Refresh and retry.');
        }
        throw err;
      }

      return ok({ requestId: req.id, task: taskItem, matchScore: best.totalScore, factors: best.factors });
    }

    const rejectMatch = path.match(/^\/allocations\/([^/]+)\/reject$/);
    if (method === 'POST' && rejectMatch) {
      requireRole(user, ['centre', 'admin']);
      const requestId = decodeURIComponent(rejectMatch[1]);
      const req = await getRequestById(requestId);
      if (!req) return fail(404, 'REQUEST_NOT_FOUND', `Request ${requestId} not found.`);
      try {
        await ddb.send(
          new UpdateCommand({
            TableName: config.tableName,
            Key: { PK: req.PK, SK: req.SK },
            UpdateExpression: 'SET #status = :rej, GSI1PK = :g1, updatedAt = :ts',
            ConditionExpression: '#status = :pending',
            ExpressionAttributeNames: { '#status': 'status' },
            ExpressionAttributeValues: {
              ':rej': 'Rejected',
              ':g1': 'REQ_STATUS#Rejected',
              ':pending': 'Pending',
              ':ts': nowStamp(),
            },
          })
        );
      } catch (err) {
        if (isConditionalFailure(err)) {
          return fail(409, 'REQUEST_NOT_PENDING', 'Only pending requests can be rejected.');
        }
        throw err;
      }
      await writeAuditLog(user.name, user.role, 'POST /allocations/reject', `Rejected ${requestId}`, 'REJECTED');
      return ok({ requestId, status: 'Rejected' });
    }

    // =========================================================
    // PICKUP TASKS (Conditional Lock + Owner Enforcement)
    // =========================================================
    if (method === 'GET' && path === '/tasks') {
      requireRole(user, ['volunteer', 'centre', 'admin']);
      const tasks = await getAllEntities<PickupTaskRecord>('TASK');
      if (user.role === 'volunteer') {
        // Strict privacy: volunteers see Available pool + ONLY their own assigned tasks.
        return ok(tasks.filter((t) => t.status === 'Available' || t.assignedVolunteerId === user.sub));
      }
      if (user.role === 'centre') {
        return ok(tasks.filter((t) => t.centreId === user.orgId));
      }
      return ok(tasks);
    }

    const claimMatch = path.match(/^\/tasks\/([^/]+)\/claim$/);
    if (method === 'POST' && claimMatch) {
      requireRole(user, ['volunteer']);
      const taskId = decodeURIComponent(claimMatch[1]);
      const existingRes = await ddb.send(
        new GetCommand({ TableName: config.tableName, Key: { PK: `TASK#${taskId}`, SK: 'META' } })
      );
      const task = existingRes.Item as PickupTaskRecord | undefined;
      if (!task) return fail(404, 'TASK_NOT_FOUND', `Task ${taskId} not found.`);

      const req = await getRequestById(task.requestId);
      const ts = nowStamp();
      try {
        const txItems: NonNullable<ConstructorParameters<typeof TransactWriteCommand>[0]['TransactItems']> = [
          {
            Update: {
              TableName: config.tableName,
              Key: { PK: `TASK#${taskId}`, SK: 'META' },
              UpdateExpression:
                'SET #status = :claimed, GSI1PK = :g1, assignedVolunteerId = :uid, assignedVolunteer = :uname, updatedAt = :ts',
              ConditionExpression: 'attribute_exists(PK) AND #status = :avail',
              ExpressionAttributeNames: { '#status': 'status' },
              ExpressionAttributeValues: {
                ':claimed': 'Claimed',
                ':g1': 'TASK_STATUS#Claimed',
                ':avail': 'Available',
                ':uid': user.sub,
                ':uname': user.name,
                ':ts': ts,
              },
            },
          },
          {
            Put: {
              TableName: config.tableName,
              Item: buildAuditItem(user.name, user.role, `POST /tasks/${taskId}/claim`, 'Atomic claim lock acquired'),
            },
          },
        ];
        if (req) {
          txItems.push({
            Update: {
              TableName: config.tableName,
              Key: { PK: req.PK, SK: req.SK },
              UpdateExpression: 'SET #status = :st, updatedAt = :ts',
              ExpressionAttributeNames: { '#status': 'status' },
              ExpressionAttributeValues: { ':st': 'Volunteer Claimed', ':ts': ts },
            },
          });
        }
        await ddb.send(new TransactWriteCommand({ TransactItems: txItems }));
      } catch (err) {
        if (isConditionalFailure(err)) {
          return fail(409, 'ALREADY_CLAIMED', `Task ${taskId} has already been claimed by another volunteer.`);
        }
        throw err;
      }

      return ok({ taskId, status: 'Claimed', assignedVolunteerId: user.sub, assignedVolunteer: user.name });
    }

    const progressMatch = path.match(/^\/tasks\/([^/]+)\/progress$/);
    if (method === 'POST' && progressMatch) {
      requireRole(user, ['volunteer', 'admin']);
      const taskId = decodeURIComponent(progressMatch[1]);
      const parsed = progressTaskSchema.safeParse(parseBody(event));
      if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid progress payload.', parsed.error.flatten());

      const existingRes = await ddb.send(
        new GetCommand({ TableName: config.tableName, Key: { PK: `TASK#${taskId}`, SK: 'META' } })
      );
      const task = existingRes.Item as PickupTaskRecord | undefined;
      if (!task) return fail(404, 'TASK_NOT_FOUND', `Task ${taskId} not found.`);
      if (user.role !== 'admin' && task.assignedVolunteerId !== user.sub) {
        return fail(403, 'FORBIDDEN', 'You can only update deliveries assigned to you.');
      }

      const validNext: Record<string, string> = {
        Claimed: 'Picked Up',
        'Picked Up': 'In Transit',
        'In Transit': 'Delivered',
      };
      if (validNext[task.status] !== parsed.data.nextStatus) {
        return fail(409, 'INVALID_TRANSITION', `Cannot move task from ${task.status} to ${parsed.data.nextStatus}.`);
      }

      const ts = nowStamp();
      const setProof = parsed.data.proofObjectKey ? true : task.photoProof;
      await ddb.send(
        new UpdateCommand({
          TableName: config.tableName,
          Key: { PK: task.PK, SK: task.SK },
          UpdateExpression: 'SET #status = :ns, GSI1PK = :g1, photoProof = :pp, proofObjectKey = :ok, updatedAt = :ts',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: {
            ':ns': parsed.data.nextStatus,
            ':g1': `TASK_STATUS#${parsed.data.nextStatus}`,
            ':pp': setProof,
            ':ok': parsed.data.proofObjectKey || task.proofObjectKey || null,
            ':ts': ts,
          },
        })
      );
      const req = await getRequestById(task.requestId);
      if (req) {
        await ddb.send(
          new UpdateCommand({
            TableName: config.tableName,
            Key: { PK: req.PK, SK: req.SK },
            UpdateExpression: 'SET #status = :ns, updatedAt = :ts',
            ExpressionAttributeNames: { '#status': 'status' },
            ExpressionAttributeValues: { ':ns': parsed.data.nextStatus, ':ts': ts },
          })
        );
      }
      await writeAuditLog(user.name, user.role, `POST /tasks/${taskId}/progress`, `Transitioned ${taskId} to ${parsed.data.nextStatus}`);
      return ok({ taskId, status: parsed.data.nextStatus, photoProof: setProof });
    }

    const cancelMatch = path.match(/^\/tasks\/([^/]+)\/cancel$/);
    if (method === 'POST' && cancelMatch) {
      requireRole(user, ['volunteer', 'admin']);
      const taskId = decodeURIComponent(cancelMatch[1]);
      const existingRes = await ddb.send(
        new GetCommand({ TableName: config.tableName, Key: { PK: `TASK#${taskId}`, SK: 'META' } })
      );
      const task = existingRes.Item as PickupTaskRecord | undefined;
      if (!task) return fail(404, 'TASK_NOT_FOUND', `Task ${taskId} not found.`);
      if (user.role !== 'admin' && task.assignedVolunteerId !== user.sub) {
        return fail(403, 'FORBIDDEN', 'You can only cancel deliveries assigned to you.');
      }
      if (task.status === 'Delivered') {
        return fail(409, 'ALREADY_DELIVERED', 'Delivered tasks cannot be cancelled.');
      }

      const ts = nowStamp();
      const txItems: NonNullable<ConstructorParameters<typeof TransactWriteCommand>[0]['TransactItems']> = [
        {
          Update: {
            TableName: config.tableName,
            Key: { PK: task.PK, SK: task.SK },
            UpdateExpression:
              'SET #status = :avail, GSI1PK = :g1, assignedVolunteerId = :null, assignedVolunteer = :null, updatedAt = :ts',
            ExpressionAttributeNames: { '#status': 'status' },
            ExpressionAttributeValues: {
              ':avail': 'Available',
              ':g1': 'TASK_STATUS#Available',
              ':null': null,
              ':ts': ts,
            },
          },
        },
        {
          Put: {
            TableName: config.tableName,
            Item: buildAuditItem(user.name, user.role, `POST /tasks/${taskId}/cancel`, 'Released task back to Available pool; request reverted to Reserved', 'WARNING'),
          },
        },
      ];
      const req = await getRequestById(task.requestId);
      if (req) {
        txItems.push({
          Update: {
            TableName: config.tableName,
            Key: { PK: req.PK, SK: req.SK },
            UpdateExpression: 'SET #status = :resv, updatedAt = :ts',
            ExpressionAttributeNames: { '#status': 'status' },
            ExpressionAttributeValues: { ':resv': 'Reserved', ':ts': ts },
          },
        });
      }
      await ddb.send(new TransactWriteCommand({ TransactItems: txItems }));
      return ok({ taskId, status: 'Available' });
    }

    const proofMatch = path.match(/^\/tasks\/([^/]+)\/proof-url$/);
    if (method === 'POST' && proofMatch) {
      requireRole(user, ['volunteer']);
      const taskId = decodeURIComponent(proofMatch[1]);
      const parsed = proofUrlSchema.safeParse(parseBody(event));
      if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Only image/jpeg, image/png, image/webp <= 5MB allowed.', parsed.error.flatten());

      const existingRes = await ddb.send(
        new GetCommand({ TableName: config.tableName, Key: { PK: `TASK#${taskId}`, SK: 'META' } })
      );
      const task = existingRes.Item as PickupTaskRecord | undefined;
      if (!task) return fail(404, 'TASK_NOT_FOUND', `Task ${taskId} not found.`);
      if (task.assignedVolunteerId !== user.sub) {
        return fail(403, 'FORBIDDEN', 'Only the assigned volunteer may upload delivery proof.');
      }

      const ext = parsed.data.contentType.split('/')[1];
      const objectKey = `proofs/${taskId}/${Date.now()}.${ext}`;
      const uploadUrl = await getSignedUrl(
        s3,
        new PutObjectCommand({
          Bucket: config.proofBucket,
          Key: objectKey,
          ContentType: parsed.data.contentType,
          ContentLength: parsed.data.fileSizeBytes,
        }),
        { expiresIn: 300 }
      );
      return ok({ uploadUrl, objectKey, expiresIn: 300 });
    }

    // =========================================================
    // SHELTER DELIVERY CONFIRMATION & DISCREPANCY
    // =========================================================
    const confirmMatch = path.match(/^\/deliveries\/([^/]+)\/confirm$/);
    if (method === 'POST' && confirmMatch) {
      requireRole(user, ['shelter', 'admin']);
      const requestId = decodeURIComponent(confirmMatch[1]);
      const req = await getRequestById(requestId);
      if (!req) return fail(404, 'REQUEST_NOT_FOUND', `Request ${requestId} not found.`);
      if (user.role === 'shelter' && req.shelterId !== user.orgId && req.ownerUserId !== user.sub) {
        return fail(403, 'FORBIDDEN', 'You can only confirm deliveries for your own shelter.');
      }
      if (req.status !== 'Delivered') {
        return fail(409, 'NOT_DELIVERED', `Request ${requestId} must be Delivered before confirmation (currently ${req.status}).`);
      }
      if (!req.matchedCentreId || !req.matchedInventoryId) {
        return fail(409, 'MISSING_BATCH', 'Request is missing matched inventory reference.');
      }

      const ts = nowStamp();
      try {
        await ddb.send(
          new TransactWriteCommand({
            TransactItems: [
              {
                Update: {
                  TableName: config.tableName,
                  Key: { PK: `CENTRE#${req.matchedCentreId}`, SK: `INV#${req.matchedInventoryId}` },
                  UpdateExpression: 'SET reserved = reserved - :qty, distributed = distributed + :qty, updatedAt = :ts',
                  ConditionExpression: 'reserved >= :qty',
                  ExpressionAttributeValues: { ':qty': req.quantity, ':ts': ts },
                },
              },
              {
                Update: {
                  TableName: config.tableName,
                  Key: { PK: req.PK, SK: req.SK },
                  UpdateExpression: 'SET #status = :fulfilled, GSI1PK = :g1, updatedAt = :ts',
                  ConditionExpression: '#status = :delivered',
                  ExpressionAttributeNames: { '#status': 'status' },
                  ExpressionAttributeValues: {
                    ':fulfilled': 'Fulfilled',
                    ':g1': 'REQ_STATUS#Fulfilled',
                    ':delivered': 'Delivered',
                    ':ts': ts,
                  },
                },
              },
              {
                Put: {
                  TableName: config.tableName,
                  Item: buildAuditItem(user.name, user.role, 'POST /deliveries/confirm', `Confirmed ${requestId}: moved ${req.quantity} ${req.category} Reserved -> Distributed`),
                },
              },
            ],
          })
        );
      } catch (err) {
        if (isConditionalFailure(err)) {
          return fail(409, 'RECONCILE_CONFLICT', 'Delivery already confirmed or reserved inventory mismatch.');
        }
        throw err;
      }

      return ok({ requestId, status: 'Fulfilled' });
    }

    const discrepancyMatch = path.match(/^\/deliveries\/([^/]+)\/discrepancy$/);
    if (method === 'POST' && discrepancyMatch) {
      requireRole(user, ['shelter', 'admin']);
      const requestId = decodeURIComponent(discrepancyMatch[1]);
      const parsed = discrepancySchema.safeParse(parseBody(event));
      if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Provide a discrepancy note (min 4 chars).', parsed.error.flatten());
      const req = await getRequestById(requestId);
      if (!req) return fail(404, 'REQUEST_NOT_FOUND', `Request ${requestId} not found.`);
      if (user.role === 'shelter' && req.shelterId !== user.orgId && req.ownerUserId !== user.sub) {
        return fail(403, 'FORBIDDEN', 'You can only report discrepancies for your own shelter.');
      }
      await ddb.send(
        new UpdateCommand({
          TableName: config.tableName,
          Key: { PK: req.PK, SK: req.SK },
          UpdateExpression: 'SET discrepancyNote = :note, updatedAt = :ts',
          ExpressionAttributeValues: { ':note': parsed.data.note, ':ts': nowStamp() },
        })
      );
      await writeAuditLog(user.name, user.role, 'POST /deliveries/discrepancy', `Flagged ${requestId}: ${parsed.data.note}`, 'WARNING');
      return ok({ requestId, flagged: true });
    }

    // =========================================================
    // ADMIN MANAGEMENT & IMMUTABLE AUDIT LOGS
    // =========================================================
    if (method === 'GET' && path === '/admin/users') {
      requireRole(user, ['admin']);
      const users = await getAllEntities<UserRecord>('USER');
      return ok(users.map(sanitizeUser));
    }

    const adminUserMatch = path.match(/^\/admin\/users\/([^/]+)$/);
    if (method === 'PUT' && adminUserMatch) {
      requireRole(user, ['admin']);
      const targetId = decodeURIComponent(adminUserMatch[1]);
      const parsed = adminUpdateUserSchema.safeParse(parseBody(event));
      if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid status.', parsed.error.flatten());
      if (targetId === user.sub && parsed.data.status === 'Suspended') {
        return fail(400, 'CANNOT_SUSPEND_SELF', 'Administrators cannot suspend their own account.');
      }
      await ddb.send(
        new UpdateCommand({
          TableName: config.tableName,
          Key: { PK: `USER#${targetId}`, SK: 'PROFILE' },
          UpdateExpression: 'SET #status = :st, tokenVersion = if_not_exists(tokenVersion, :one) + :one, updatedAt = :ts',
          ConditionExpression: 'attribute_exists(PK)',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: { ':st': parsed.data.status, ':one': 1, ':ts': nowStamp() },
        })
      );
      await writeAuditLog(
        user.name,
        user.role,
        `PUT /admin/users/${targetId}`,
        `Changed account status to ${parsed.data.status}`,
        parsed.data.status === 'Suspended' ? 'WARNING' : 'SUCCESS'
      );
      return ok({ id: targetId, status: parsed.data.status });
    }

    if (method === 'GET' && path === '/admin/audit-logs') {
      requireRole(user, ['admin']);
      const res = await ddb.send(
        new QueryCommand({
          TableName: config.tableName,
          IndexName: 'GSI1',
          KeyConditionExpression: 'GSI1PK = :pk',
          ExpressionAttributeValues: { ':pk': 'AUDIT' },
          ScanIndexForward: false,
          Limit: 100,
        })
      );
      return ok(res.Items || []);
    }

    // =========================================================
    // READ-ONLY AI ADVISORY ASSISTANT (Strictly non-mutating)
    // =========================================================
    if (method === 'POST' && path === '/assistant/advise') {
      const parsed = assistantQuerySchema.safeParse(parseBody(event));
      if (!parsed.success) return fail(400, 'VALIDATION_ERROR', 'Invalid assistant query.', parsed.error.flatten());

      const [allInv, allReqs, allTasks] = await Promise.all([
        getAllEntities<InventoryRecord>('INVENTORY'),
        getAllEntities<SupplyRequestRecord>('REQUEST'),
        getAllEntities<PickupTaskRecord>('TASK'),
      ]);

      // Scope records strictly to caller's role & tenant before building anonymized context.
      const scopedInv =
        user.role === 'centre' ? allInv.filter((i) => i.centreId === user.orgId || i.ownerUserId === user.sub) : allInv;
      const scopedReqs =
        user.role === 'shelter'
          ? allReqs.filter((r) => r.shelterId === user.orgId || r.ownerUserId === user.sub)
          : user.role === 'centre'
            ? allReqs.filter((r) => r.status === 'Pending' || r.matchedCentreId === user.orgId)
            : user.role === 'admin'
              ? allReqs
              : [];
      const scopedTasks =
        user.role === 'volunteer'
          ? allTasks.filter((t) => t.status === 'Available')
          : user.role === 'centre'
            ? allTasks.filter((t) => t.centreId === user.orgId)
            : user.role === 'admin'
              ? allTasks
              : [];

      const advisory = await runAdvisoryAgent({
        user,
        question: parsed.data.question,
        maxDistanceKm: parsed.data.maxDistanceKm,
        inventory: scopedInv,
        requests: scopedReqs,
        tasks: scopedTasks,
      });
      return ok(advisory);
    }

    // Analytics summary (role-authenticated)
    if (method === 'GET' && path === '/analytics/summary') {
      const [inv, reqs, users] = await Promise.all([
        getAllEntities<InventoryRecord>('INVENTORY'),
        getAllEntities<SupplyRequestRecord>('REQUEST'),
        getAllEntities<UserRecord>('USER'),
      ]);
      const totalStock = inv.reduce((a, i) => a + i.available, 0);
      const totalReserved = inv.reduce((a, i) => a + i.reserved, 0);
      const totalDistributed = inv.reduce((a, i) => a + i.distributed, 0);
      const activeRequests = reqs.filter((r) => r.status !== 'Fulfilled' && r.status !== 'Rejected').length;
      const fulfilledCount = reqs.filter((r) => r.status === 'Fulfilled' || r.status === 'Delivered').length;
      return ok({
        totalStock,
        totalReserved,
        totalDistributed,
        activeRequests,
        verifiedVolunteers: users.filter((u) => u.role === 'volunteer' && u.status === 'Active').length,
        totalUsers: users.length,
        fulfillmentRate: reqs.length ? Math.round((fulfilledCount / reqs.length) * 100) : 0,
      });
    }

    return fail(404, 'NOT_FOUND', `Route ${method} ${path} not found.`);
  } catch (err) {
    if (err instanceof AuthError) {
      return fail(err.statusCode, err.code, err.message);
    }
    console.error(JSON.stringify({ level: 'ERROR', method, path, error: (err as Error)?.message }));
    return fail(500, 'INTERNAL_ERROR', 'An unexpected server error occurred.');
  }
}
