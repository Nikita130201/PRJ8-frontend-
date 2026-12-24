import { createLocalDemo } from './localVendors.js';
import { randomBytes } from 'node:crypto';
import { createSessionHandler } from './session.js';

export function localSession(server) {
  const session =
    server.config.command === 'serve' && !server.config.isPreview
      ? createLocalDemo()
      : createSessionHandler(randomBytes(32), false);
  server.middlewares.use('/.netlify/functions/session', async (req, res, next) => {
    try {
      const response = await session(
        new Request(new URL(req.url, 'http://localhost/'), {
          method: req.method,
          headers: req.headers,
          body: req.method === 'POST' ? req : undefined,
          duplex: 'half',
        }),
      );
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    } catch (error) {
      next(error);
    }
  });
}
