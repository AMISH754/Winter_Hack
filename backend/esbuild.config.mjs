import { build } from 'esbuild';

await build({
  entryPoints: ['src/handlers/api.ts', 'src/local-server.ts', 'src/seed-local.ts', 'src/verify-local.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  outdir: 'dist',
  external: [
    '@aws-sdk/client-dynamodb',
    '@aws-sdk/lib-dynamodb',
    '@aws-sdk/client-s3',
    '@aws-sdk/s3-request-presigner',
  ],
});
