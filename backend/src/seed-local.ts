import {
  CreateTableCommand,
  DescribeTableCommand,
  ResourceNotFoundException,
} from '@aws-sdk/client-dynamodb';
import { CreateBucketCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { hashPassword } from './lib/auth.js';
import { config } from './lib/config.js';
import { buildAuditItem, ddb, rawDynamo, s3 } from './lib/db.js';
import type { RoleId } from './lib/types.js';

async function ensureTable() {
  try {
    await rawDynamo.send(new DescribeTableCommand({ TableName: config.tableName }));
    console.log(`Table ${config.tableName} already exists.`);
  } catch (err) {
    if (!(err instanceof ResourceNotFoundException)) throw err;
    await rawDynamo.send(
      new CreateTableCommand({
        TableName: config.tableName,
        BillingMode: 'PAY_PER_REQUEST',
        AttributeDefinitions: [
          { AttributeName: 'PK', AttributeType: 'S' },
          { AttributeName: 'SK', AttributeType: 'S' },
          { AttributeName: 'GSI1PK', AttributeType: 'S' },
          { AttributeName: 'GSI1SK', AttributeType: 'S' },
        ],
        KeySchema: [
          { AttributeName: 'PK', KeyType: 'HASH' },
          { AttributeName: 'SK', KeyType: 'RANGE' },
        ],
        GlobalSecondaryIndexes: [
          {
            IndexName: 'GSI1',
            KeySchema: [
              { AttributeName: 'GSI1PK', KeyType: 'HASH' },
              { AttributeName: 'GSI1SK', KeyType: 'RANGE' },
            ],
            Projection: { ProjectionType: 'ALL' },
          },
        ],
      })
    );
    console.log(`Created DynamoDB table ${config.tableName}.`);
  }
}

async function ensureBucket() {
  if (process.env.SKIP_S3_INIT === 'true') {
    console.log('Skipping S3 bucket init (SKIP_S3_INIT=true).');
    return;
  }
  try {
    await s3.send(new HeadBucketCommand({ Bucket: config.proofBucket }));
    console.log(`Bucket ${config.proofBucket} already exists.`);
  } catch {
    try {
      await s3.send(new CreateBucketCommand({ Bucket: config.proofBucket }));
      console.log(`Created S3 bucket ${config.proofBucket}.`);
    } catch (err) {
      console.warn(`S3 bucket init skipped (no local S3 endpoint reachable): ${(err as Error)?.message}`);
    }
  }
}

async function putIfAbsent(item: Record<string, unknown>) {
  try {
    await ddb.send(
      new PutCommand({
        TableName: config.tableName,
        Item: item,
        ConditionExpression: 'attribute_not_exists(PK)',
      })
    );
  } catch (err) {
    if ((err as { name?: string })?.name !== 'ConditionalCheckFailedException') throw err;
  }
}

async function seed() {
  await ensureTable();
  await ensureBucket();

  const demoPassword = process.env.SEED_DEMO_PASSWORD || 'BlanketRun#123';
  const ts = '2026-12-17 18:00';

  const centres = [
    {
      PK: 'CENTRE#CTR-001',
      SK: 'META',
      entityType: 'CENTRE',
      id: 'CTR-001',
      name: 'Helping Hands Foundation',
      address: 'Sector 4 Logistics Hub, Ranchi',
      coords: { lat: 23.3441, lng: 85.3096 },
      contact: '+91 98351 44012',
      status: 'Active',
    },
    {
      PK: 'CENTRE#CTR-002',
      SK: 'META',
      entityType: 'CENTRE',
      id: 'CTR-002',
      name: 'Northside Warmth Hub',
      address: 'Kanke Road Depot, Ranchi',
      coords: { lat: 23.3912, lng: 85.321 },
      contact: '+91 94311 88219',
      status: 'Active',
    },
  ];
  for (const c of centres) await putIfAbsent(c);

  const users: Array<{ id: string; email: string; name: string; role: RoleId; orgId: string; location: string }> = [
    { id: 'USR-01', email: 'ops@helpinghands.org', name: 'Helping Hands Foundation', role: 'centre', orgId: 'CTR-001', location: 'Sector 4, Ranchi' },
    { id: 'USR-02', email: 'depot@northsidewarmth.org', name: 'Northside Warmth Hub', role: 'centre', orgId: 'CTR-002', location: 'Kanke Rd, Ranchi' },
    { id: 'USR-03', email: 'care@hopefoundation.org', name: 'Hope Foundation Shelter', role: 'shelter', orgId: 'SHL-001', location: 'Station Rd, Ranchi' },
    { id: 'USR-04', email: 'intake@sunriseshelter.org', name: 'Sunrise Night Shelter', role: 'shelter', orgId: 'SHL-002', location: 'Harmu, Ranchi' },
    { id: 'USR-05', email: 'priya.vol@blanketrun.in', name: 'Priya Sharma', role: 'volunteer', orgId: 'USR-05', location: 'Lalpur, Ranchi' },
    { id: 'USR-06', email: 'rohan.vol@blanketrun.in', name: 'Rohan Verma', role: 'volunteer', orgId: 'USR-06', location: 'Morabadi, Ranchi' },
  ];
  for (const u of users) {
    await putIfAbsent({
      PK: `USER#${u.id}`,
      SK: 'PROFILE',
      GSI1PK: `USER_EMAIL#${u.email}`,
      GSI1SK: `USER#${u.id}`,
      entityType: 'USER',
      ...u,
      status: 'Active',
      verified: true,
      passwordHash: hashPassword(demoPassword),
      tokenVersion: 1,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // Controlled local/demo administrator account (NEVER created in production).
  const isProduction = process.env.NODE_ENV === 'production';
  const allowDemoAdmin = process.env.ALLOW_DEMO_ADMIN !== 'false';
  const resetDemoAdmin = process.env.RESET_DEMO_ADMIN === 'true';
  if (!isProduction && allowDemoAdmin) {
    const adminEmail = (process.env.DEMO_ADMIN_EMAIL || 'admin@blanketrun.demo').trim().toLowerCase();
    const adminPassword = process.env.DEMO_ADMIN_PASSWORD || 'BlanketRun@Demo2026!';
    const adminItem = {
      PK: 'USER#USR-ADMIN',
      SK: 'PROFILE',
      GSI1PK: `USER_EMAIL#${adminEmail}`,
      GSI1SK: 'USER#USR-ADMIN',
      entityType: 'USER',
      id: 'USR-ADMIN',
      email: adminEmail,
      name: 'Platform Administrator',
      role: 'admin' as RoleId,
      orgId: 'ADMIN',
      location: 'Ranchi HQ',
      status: 'Active',
      verified: true,
      passwordHash: hashPassword(adminPassword),
      tokenVersion: 1,
      createdAt: ts,
      updatedAt: ts,
    };
    if (resetDemoAdmin) {
      await ddb.send(new PutCommand({ TableName: config.tableName, Item: adminItem }));
      console.log(`Demo admin account reset for ${adminEmail}.`);
    } else {
      await putIfAbsent(adminItem);
      console.log(`Demo admin account ensured for ${adminEmail}.`);
    }
  } else {
    console.log('Skipping demo admin seed (production or ALLOW_DEMO_ADMIN=false).');
  }

  const inventory = [
    { id: 'INV-101', centreId: 'CTR-001', centreName: 'Helping Hands Foundation', ownerUserId: 'USR-01', category: 'Blankets', description: 'Heavy wool thermal blankets (2.4kg)', total: 100, available: 100, reserved: 0, distributed: 0, condition: 'New' },
    { id: 'INV-102', centreId: 'CTR-001', centreName: 'Helping Hands Foundation', ownerUserId: 'USR-01', category: 'Jackets', description: 'Insulated windproof winter parkas', total: 50, available: 50, reserved: 0, distributed: 0, condition: 'Like New' },
    { id: 'INV-103', centreId: 'CTR-001', centreName: 'Helping Hands Foundation', ownerUserId: 'USR-01', category: 'Sweaters', description: 'Knitted fleece & wool pullovers', total: 30, available: 12, reserved: 18, distributed: 0, condition: 'Good' },
    { id: 'INV-201', centreId: 'CTR-002', centreName: 'Northside Warmth Hub', ownerUserId: 'USR-02', category: 'Blankets', description: 'Quilted cotton-fill winter blankets', total: 65, available: 50, reserved: 15, distributed: 0, condition: 'New' },
  ];
  for (const inv of inventory) {
    await putIfAbsent({
      PK: `CENTRE#${inv.centreId}`,
      SK: `INV#${inv.id}`,
      GSI1PK: `CAT#${inv.category}`,
      GSI1SK: `INV#${inv.id}`,
      entityType: 'INVENTORY',
      ...inv,
      updatedAt: ts,
    });
  }

  const requests = [
    { id: 'REQ-501', shelterId: 'SHL-001', ownerUserId: 'USR-03', shelterName: 'Hope Foundation Shelter', location: 'Station Road Night Wing, Ranchi', distanceKm: 3.4, peopleServed: 140, category: 'Blankets', quantity: 40, priority: 'Critical', requiredBy: '2026-12-18', notes: 'Cold wave alert.', status: 'Pending', matchedCentreId: null, matchedCentreName: null, matchedInventoryId: null },
    { id: 'REQ-503', shelterId: 'SHL-002', ownerUserId: 'USR-04', shelterName: 'Sunrise Night Shelter', location: 'Harmu Housing Colony, Ranchi', distanceKm: 6.2, peopleServed: 95, category: 'Blankets', quantity: 70, priority: 'High', requiredBy: '2026-12-19', notes: 'Full dormitory restock.', status: 'Pending', matchedCentreId: null, matchedCentreName: null, matchedInventoryId: null },
    { id: 'REQ-504', shelterId: 'SHL-002', ownerUserId: 'USR-04', shelterName: 'Sunrise Night Shelter', location: 'Harmu Housing Colony, Ranchi', distanceKm: 6.2, peopleServed: 95, category: 'Blankets', quantity: 15, priority: 'Normal', requiredBy: '2026-12-18', notes: 'Emergency reserve batch.', status: 'Delivered', matchedCentreId: 'CTR-002', matchedCentreName: 'Northside Warmth Hub', matchedInventoryId: 'INV-201' },
    { id: 'REQ-498', shelterId: 'SHL-001', ownerUserId: 'USR-03', shelterName: 'Asha Kiran Winter Home', location: 'Lalpur Chowk, Ranchi', distanceKm: 4.1, peopleServed: 70, category: 'Sweaters', quantity: 18, priority: 'High', requiredBy: '2026-12-18', notes: 'Ready for pickup.', status: 'Reserved', matchedCentreId: 'CTR-001', matchedCentreName: 'Helping Hands Foundation', matchedInventoryId: 'INV-103' },
  ];
  for (const r of requests) {
    await putIfAbsent({
      PK: `SHELTER#${r.shelterId}`,
      SK: `REQ#${r.id}`,
      GSI1PK: `REQ_STATUS#${r.status}`,
      GSI1SK: `REQ#${r.id}`,
      entityType: 'REQUEST',
      ...r,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  await putIfAbsent({
    PK: 'TASK#PK-205',
    SK: 'META',
    GSI1PK: 'TASK_STATUS#Available',
    GSI1SK: 'TASK#PK-205',
    entityType: 'TASK',
    id: 'PK-205',
    requestId: 'REQ-498',
    centreId: 'CTR-001',
    centreName: 'Helping Hands Foundation',
    shelterId: 'SHL-001',
    shelterName: 'Asha Kiran Winter Home',
    pickupAddress: 'Sector 4 Logistics Hub, Ranchi',
    deliveryAddress: 'Lalpur Chowk, Ranchi',
    distanceKm: 4.1,
    category: 'Sweaters',
    quantity: 18,
    priority: 'High',
    status: 'Available',
    assignedVolunteerId: null,
    assignedVolunteer: null,
    photoProof: false,
    createdAt: ts,
    updatedAt: ts,
  });

  await putIfAbsent(buildAuditItem('System Seed', 'System', 'SEED', 'Initialized LocalStack Blanket Run table & bucket'));
  console.log('Seed completed cleanly.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
