import { vendorReader } from './vendorReader.js';
import { loadEnv } from 'vite';
import { createLocalDemo } from './localVendors.js';
import { randomBytes } from 'node:crypto';
import { createSessionHandler } from './session.js';

export function localSession(server) {
  const session =
    server.config.command === 'serve' && !server.config.isPreview
      ? createLocalDemo()
      : createSessionHandler(randomBytes(32), false);
  if (server.config.command === 'serve' && !server.config.isPreview) {
    const env = loadEnv(server.config.mode, server.config.root, 'VENDORS_API_BASE');
    const read = vendorReader(session, env.VENDORS_API_BASE);
    server.middlewares.use('/__vendor-page', async (req, res, next) => {
      try {
        const result = await read(
          new Request(new URL(req.url, 'http://localhost/'), {
            method: req.method,
            headers: req.headers,
          }),
          req.socket.remoteAddress,
        );
        res.writeHead(result.status, Object.fromEntries(result.headers));
        res.end(await result.text());
      } catch (error) {
        next(error);
      }
    });
  }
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
