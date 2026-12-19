import crypto from 'node:crypto';
import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { config } from './config.js';
import { ddb } from './db.js';
import type { AuthUser, HttpApiEvent, RoleId, UserRecord } from './types.js';

const VALID_ROLES = new Set<RoleId>(['centre', 'shelter', 'volunteer', 'admin']);

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function fromB64url(input: string): Buffer {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  return Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

export function signLocalJwt(payload: {
  sub: string;
  email: string;
  name: string;
  role: RoleId;
  orgId: string;
  tv: number;
}): { token: string; expiresIn: number; exp: number } {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + config.tokenTtlSeconds;
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(
    JSON.stringify({
      ...payload,
      iat: now,
      exp,
      iss: 'blanket-run-local',
    })
  );
  const sig = b64url(
    crypto.createHmac('sha256', config.localJwtSecret).update(`${header}.${body}`).digest()
  );
  return {
    token: `${header}.${body}.${sig}`,
    expiresIn: config.tokenTtlSeconds,
    exp,
  };
}

function verifyLocalJwtSignature(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = b64url(
    crypto.createHmac('sha256', config.localJwtSecret).update(`${header}.${body}`).digest()
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(fromB64url(body).toString('utf8')) as Record<string, unknown>;
    const now = Math.floor(Date.now() / 1000);
    if (typeof parsed.exp !== 'number' || parsed.exp <= now) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export class AuthError extends Error {
  statusCode: number;
  code: string;
  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getBearerToken(event: HttpApiEvent): string | null {
  const headers = event.headers || {};
  const raw = headers.authorization || headers.Authorization;
  if (!raw || !raw.startsWith('Bearer ')) return null;
  const token = raw.slice(7).trim();
  return token || null;
}

export async function authenticateRequest(event: HttpApiEvent): Promise<AuthUser> {
  // Production AWS Mode: API Gateway HTTP API validates Cognito JWT before Lambda executes.
  if (config.authMode === 'cognito') {
    const claims = event.requestContext.authorizer?.jwt?.claims;
    if (!claims || typeof claims.sub !== 'string') {
      throw new AuthError(401, 'UNAUTHORIZED', 'Missing or invalid Cognito JWT claims.');
    }
    const groupsRaw = claims['cognito:groups'];
    const groups: string[] = Array.isArray(groupsRaw)
      ? groupsRaw.map(String)
      : typeof groupsRaw === 'string'
        ? groupsRaw.replace(/^\[|\]$/g, '').split(',').map((s) => s.trim()).filter(Boolean)
        : [];
    const customRole = typeof claims['custom:role'] === 'string' ? claims['custom:role'] : '';
    const derivedRole = (groups.find((g) => VALID_ROLES.has(g as RoleId)) ||
      (VALID_ROLES.has(customRole as RoleId) ? customRole : 'volunteer')) as RoleId;

    // Cross-check active/suspended status in DynamoDB so Admin suspensions take effect immediately.
    const existing = await ddb.send(
      new GetCommand({
        TableName: config.tableName,
        Key: { PK: `USER#${claims.sub}`, SK: 'PROFILE' },
      })
    );
    const userItem = existing.Item as UserRecord | undefined;
    if (userItem && userItem.status === 'Suspended') {
      throw new AuthError(403, 'ACCOUNT_SUSPENDED', 'This account has been suspended by an administrator.');
    }

    return {
      sub: claims.sub,
      email: String(claims.email || userItem?.email || ''),
      name: String(claims.name || userItem?.name || claims.email || 'User'),
      role: userItem?.role || derivedRole,
      orgId: String(claims['custom:orgId'] || userItem?.orgId || claims.sub),
      verified: claims.email_verified === true || claims.email_verified === 'true' || Boolean(userItem?.verified),
      status: userItem?.status || 'Active',
    };
  }

  // Local Dev Mode (LocalStack): Verify HS256 JWT + live revocation + account status.
  const token = getBearerToken(event);
  if (!token) {
    throw new AuthError(401, 'UNAUTHORIZED', 'Missing Bearer token.');
  }
  const claims = verifyLocalJwtSignature(token);
  if (!claims || typeof claims.sub !== 'string') {
    throw new AuthError(401, 'TOKEN_INVALID_OR_EXPIRED', 'Session token is invalid or expired.');
  }

  const res = await ddb.send(
    new GetCommand({
      TableName: config.tableName,
      Key: { PK: `USER#${claims.sub}`, SK: 'PROFILE' },
    })
  );
  const user = res.Item as UserRecord | undefined;
  if (!user) {
    throw new AuthError(401, 'USER_NOT_FOUND', 'User account no longer exists.');
  }
  if (user.status === 'Suspended') {
    throw new AuthError(403, 'ACCOUNT_SUSPENDED', 'This account has been suspended by an administrator.');
  }
  if (!user.verified) {
    throw new AuthError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email address before continuing.');
  }
  if (claims.tv !== user.tokenVersion) {
    throw new AuthError(401, 'TOKEN_REVOKED', 'Session has been logged out or invalidated.');
  }

  return {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    orgId: user.orgId,
    verified: user.verified,
    status: user.status,
  };
}

export function requireRole(user: AuthUser, allowed: RoleId[]): void {
  if (!allowed.includes(user.role)) {
    throw new AuthError(
      403,
      'FORBIDDEN',
      `Role '${user.role}' is not authorized to perform this action.`
    );
  }
}
