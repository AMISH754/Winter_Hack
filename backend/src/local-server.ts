import http from 'node:http';
import { handler } from './handlers/api.js';
import { config } from './lib/config.js';
import type { HttpApiEvent } from './lib/types.js';

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${config.port}`);
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const body = chunks.length ? Buffer.concat(chunks).toString('utf8') : null;

  const headers: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(req.headers)) {
    headers[k] = Array.isArray(v) ? v.join(',') : v;
  }

  const event: HttpApiEvent = {
    rawPath: url.pathname,
    rawQueryString: url.search.slice(1),
    queryStringParameters: Object.fromEntries(url.searchParams.entries()),
    headers,
    body,
    requestContext: {
      http: {
        method: req.method || 'GET',
        path: url.pathname,
      },
    },
  };

  const result = await handler(event);
  res.writeHead(result.statusCode, result.headers);
  res.end(result.body);
});

server.listen(config.port, '127.0.0.1', () => {
  console.log(
    JSON.stringify({
      msg: 'Blanket Run local API listening',
      url: `http://127.0.0.1:${config.port}`,
      authMode: config.authMode,
      endpointUrl: config.endpointUrl || 'default-aws',
      tableName: config.tableName,
    })
  );
});
