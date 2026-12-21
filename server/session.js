import { createHmac, timingSafeEqual } from 'node:crypto';
import { demoPartner } from './demoPartner.js';

const lifetime = 8 * 60 * 60;

// This account only has access to a shared, fictional partner profile.
export function createSessionHandler(key, secure = true) {
  const sign = (expires) => createHmac('sha256', key).update(expires).digest('hex');
  const cookie = (value, age) =>
    `vider_demo=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${secure ? '; Secure' : ''}`;

  return async function session(request) {
    const headers = new Headers({ 'Cache-Control': 'private, no-store' });
    const reply = (data, status = 200) => Response.json(data, { status, headers });

    if (request.method === 'GET') {
      const statusOnly = new URL(request.url).searchParams.has('status');
      const match = request.headers
        .get('cookie')
        ?.match(/(?:^|;\s*)vider_demo=(\d+)\.([a-f0-9]{64})(?:;|$)/);
      if (
        !match ||
        Number(match[1]) <= Date.now() ||
        !timingSafeEqual(Buffer.from(match[2]), Buffer.from(sign(match[1])))
      ) {
        return reply(null, statusOnly ? 200 : 401);
      }
      if (statusOnly) return reply({ expires: Number(match[1]) });
      return reply({ partner: demoPartner, expires: Number(match[1]) });
    }
    if (!['POST', 'DELETE'].includes(request.method)) return reply(null, 405);
    if (
      request.headers.get('content-type') !== 'application/json' ||
      request.headers.get('sec-fetch-site') === 'cross-site'
    )
      return reply(null, 403);

    if (request.method === 'DELETE') {
      headers.set('Set-Cookie', cookie('', 0));
      return reply(null);
    }
    const input = await request.json().catch(() => null);
    if (input?.login !== 'admin' || input?.password !== 'admin') return reply(null, 401);
    const expires = String(Date.now() + lifetime * 1000);
    headers.set('Set-Cookie', cookie(expires + '.' + sign(expires), lifetime));
    return reply({ ok: true });
  };
}
