import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionHandler } from './session.js';

const session = createSessionHandler('test-key');
const request = (method, body, cookie = '') =>
  new Request('https://example.test/.netlify/functions/session', {
    method,
    headers: { 'Content-Type': 'application/json', cookie },
    body: JSON.stringify(body),
  });

test('demo profile requires a session', async () => {
  assert.equal((await session(request('GET'))).status, 401);
  assert.equal((await session(request('POST', { login: 'admin', password: 'wrong' }))).status, 401);
});

test('demo login, profile and logout', async () => {
  const login = await session(request('POST', { login: 'admin', password: 'admin' }));
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  const profile = await session(request('GET', undefined, cookie.split(';')[0]));
  assert.equal(profile.headers.get('cache-control'), 'private, no-store');
  assert.equal((await profile.json()).partner.id, 'VB-0421');
  const logout = await session(request('DELETE'));
  assert.match(logout.headers.get('set-cookie'), /Max-Age=0/);
});

test('landing status returns only the session expiry to signed-in visitors', async () => {
  const url = 'https://example.test/.netlify/functions/session?status';
  const guest = await session(new Request(url));
  assert.equal(guest.status, 200);
  assert.equal(await guest.json(), null);
  const login = await session(request('POST', { login: 'admin', password: 'admin' }));
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const status = await session(new Request(url, { headers: { cookie } }));
  const data = await status.json();
  assert.deepEqual(Object.keys(data), ['expires']);
  assert.ok(data.expires > Date.now());
});
