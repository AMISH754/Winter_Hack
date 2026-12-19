import crypto from 'node:crypto';

const EPHEMERAL_LOCAL_SECRET = crypto.randomBytes(32).toString('hex');

export const config = {
  region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'ap-south-1',
  endpointUrl: process.env.AWS_ENDPOINT_URL || undefined,
  tableName: process.env.TABLE_NAME || 'BlanketRunTable-local',
  proofBucket: process.env.PROOF_BUCKET || 'blanket-run-proofs-local',
  authMode: (process.env.AUTH_MODE === 'cognito' ? 'cognito' : 'local') as 'cognito' | 'local',
  allowedOrigin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173',
  port: Number(process.env.PORT || 3000),
  tokenTtlSeconds: Number(process.env.LOCAL_TOKEN_TTL_SECONDS || 3600),
  // Never hardcoded; uses env var if supplied or ephemeral CSPRNG per local server boot.
  localJwtSecret: process.env.LOCAL_JWT_SECRET || EPHEMERAL_LOCAL_SECRET,
};
