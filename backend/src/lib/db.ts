import crypto from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';
import { config } from './config.js';

const clientOpts = config.endpointUrl
  ? {
      region: config.region,
      endpoint: config.endpointUrl,
      // LocalStack accepts dummy non-secret strings; real AWS uses IAM Role / SSO.
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'localdev',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'localdev',
      },
    }
  : { region: config.region };

export const rawDynamo = new DynamoDBClient(clientOpts);
export const ddb = DynamoDBDocumentClient.from(rawDynamo, {
  marshallOptions: { removeUndefinedValues: true },
});

export const s3 = new S3Client({
  ...clientOpts,
  forcePathStyle: Boolean(config.endpointUrl),
});

export function buildAuditItem(
  actor: string,
  role: string,
  operation: string,
  detail: string,
  status = 'SUCCESS'
) {
  const now = new Date();
  const iso = now.toISOString();
  const day = iso.slice(0, 10);
  const shortId = crypto.randomBytes(3).toString('hex');
  return {
    PK: `AUDIT#${day}`,
    SK: `TS#${iso}#${shortId}`,
    GSI1PK: 'AUDIT',
    GSI1SK: `TS#${iso}#${shortId}`,
    entityType: 'AUDIT',
    id: `AUD-${shortId.toUpperCase()}`,
    timestamp: `${day} ${iso.slice(11, 19)}`,
    actor,
    role,
    operation,
    detail,
    txId: `ddb-tx-${shortId}`,
    status,
  };
}

export async function writeAuditLog(
  actor: string,
  role: string,
  operation: string,
  detail: string,
  status = 'SUCCESS'
): Promise<void> {
  await ddb.send(
    new PutCommand({
      TableName: config.tableName,
      Item: buildAuditItem(actor, role, operation, detail, status),
    })
  );
}
