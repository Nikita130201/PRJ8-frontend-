import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalDemo } from './localVendors.js';
import { createLedger } from '../src/components/Dashboard/ledger.js';

const request = (path, body, cookie = '', method = body ? 'POST' : 'GET') =>
  new Request('http://localhost/session' + path, {
    method,
    headers: { cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
const token = (response) => response.headers.get('set-cookie').split(';')[0];
const admin = { login: 'admin', password: 'admin' };
const vendor = { name: 'Тест', login: 'vendor003', telegram: '123456789' };

test('local registration is admin-only and credentials work for one isolated profile', async () => {
  const handle = createLocalDemo();
  assert.equal((await handle(request('?vendors', vendor))).status, 403);
  const cookie = token(await handle(request('', admin)));
  const created = await handle(request('?vendors', vendor, cookie));
  assert.equal(created.status, 201);
  const { password, vendor: profile } = await created.json();
  assert.equal(
    (await handle(request('?vendors', { ...vendor, login: 'VENDOR003', telegram: '999' }, cookie)))
      .status,
    409,
  );
  assert.equal(
    (await handle(request('?vendors', { ...vendor, login: 'new' }, cookie))).status,
    409,
  );
  assert.equal(
    (await handle(request('?vendors', { ...vendor, telegram: '@test' }, cookie))).status,
    400,
  );
  const rows = await (await handle(request('?vendors', undefined, cookie))).json();
  assert.deepEqual(rows[0], profile);
  assert.deepEqual(Object.keys(profile).sort(), [
    'archivedAt',
    'blocked',
    'createdAt',
    'id',
    'lastLogin',
    'login',
    'name',
    'note',
    'telegram',
  ]);
  const user = token(await handle(request('', { login: vendor.login, password })));
  for (const body of [undefined, vendor])
    assert.equal((await handle(request('?vendors', body, user))).status, 403);
  const data = await (await handle(request('', undefined, user))).json();
  assert.equal(data.admin, false);
  assert.equal(data.partner.name, vendor.name);
  const ledger = createLedger(data.partner.devices, '2026-12-24', '2026-12-24', []);
  assert.equal(ledger.balance, 0);
  assert.equal(ledger.transactions.length, 0);
  await handle(request('', undefined, user, 'DELETE'));
  assert.equal((await handle(request('', undefined, user))).status, 401);
  assert.equal(
    (await createLocalDemo()(request('', { login: vendor.login, password }))).status,
    401,
  );
});

test('only admins can reset and archive, revoking every session for that vendor', async () => {
  const handle = createLocalDemo();
  const cookie = token(await handle(request('', admin)));
  const created = await (await handle(request('?vendors', vendor, cookie))).json();
  const login = (password) => handle(request('', { login: vendor.login, password }));
  const first = token(await login(created.password));
  const second = token(await login(created.password));
  const path = '?vendors&id=' + created.vendor.id;
  const reset = (who) => handle(request(path + '&action=reset', undefined, who, 'POST'));
  const remove = (who) => handle(request(path, undefined, who, 'DELETE'));
  for (const who of ['', first]) {
    assert.equal((await reset(who)).status, 403);
    assert.equal((await remove(who)).status, 403);
  }
  const { password } = await (await reset(cookie)).json();
  assert.notEqual(password, created.password);
  for (const who of [first, second])
    assert.equal((await handle(request('', undefined, who))).status, 401);
  assert.equal((await login(created.password)).status, 401);
  const fresh = token(await login(password));
  assert.equal((await remove(cookie)).status, 200);
  assert.equal((await handle(request('', undefined, fresh))).status, 401);
  assert.equal((await login(password)).status, 401);
  assert.equal((await remove(cookie)).status, 409);
  assert.equal((await reset(cookie)).status, 409);
  assert.equal((await handle(request('?vendors', vendor, cookie))).status, 409);
  const list = async (view) =>
    (await handle(request('?vendors&view=' + view, undefined, cookie))).json();
  assert.ok(!(await list('vendors')).some((v) => v.id === created.vendor.id));
  assert.equal((await list('archive'))[0].id, created.vendor.id);
  const restore = (who) => handle(request(path + '&action=restore', undefined, who, 'POST'));
  assert.equal((await restore(first)).status, 403);
  assert.equal((await restore(cookie)).status, 200);
  assert.equal((await list('archive')).length, 0);
  assert.equal((await list('vendors'))[0].id, created.vendor.id);
  const renewed = token(await login(password));
  assert.equal((await handle(request('?vendors&view=audit', undefined, renewed))).status, 403);
  const events = await list('audit');
  assert.deepEqual(
    events.map((e) => e.action),
    ['restore', 'archive', 'reset', 'create'],
  );
  for (const entry of events) {
    assert.deepEqual(Object.keys(entry).sort(), [
      'action',
      'actor',
      'at',
      'id',
      'login',
      'vendorId',
    ]);
    assert.equal(entry.vendorId, created.vendor.id);
  }
});

test('editing preserves identity and private notes, blocking revokes access until unblocked', async () => {
  const handle = createLocalDemo();
  const cookie = token(await handle(request('', admin)));
  const created = await (await handle(request('?vendors', vendor, cookie))).json();
  const login = (login) => handle(request('', { login, password: created.password }));
  const user = token(await login(vendor.login));
  const change = (action, body, who = cookie) =>
    handle(request('?vendors&id=' + created.vendor.id + '&action=' + action, body, who, 'POST'));
  const fields = {
    name: 'Новое имя',
    login: 'updated',
    telegram: '1234567890',
    note: 'Только администратор',
  };
  for (const action of ['edit', 'block', 'unblock'])
    assert.equal((await change(action, fields, user)).status, 403);
  assert.equal((await change('edit', { ...fields, login: 'vendor001' })).status, 409);
  assert.equal((await change('edit', { ...fields, telegram: '100000002' })).status, 409);
  const { vendor: updated } = await (await change('edit', fields)).json();
  assert.equal(updated.id, created.vendor.id);
  assert.equal(updated.note, fields.note);
  assert.ok(updated.lastLogin >= updated.createdAt);
  const session = await (await handle(request('', undefined, user))).json();
  assert.equal(session.partner.name, fields.name);
  assert.ok(!JSON.stringify(session).includes(fields.note));
  assert.equal((await login(vendor.login)).status, 401);
  const other = token(await login(fields.login));
  assert.equal((await (await change('block')).json()).vendor.blocked, true);
  for (const key of [user, other])
    assert.equal((await handle(request('', undefined, key))).status, 401);
  assert.equal((await login(fields.login)).status, 401);
  assert.equal((await change('archive')).status, 200);
  assert.equal((await (await change('restore')).json()).vendor.blocked, true);
  assert.equal((await login(fields.login)).status, 401);
  assert.equal((await (await change('unblock')).json()).vendor.blocked, false);
  assert.equal((await login(fields.login)).status, 200);
});

test('personal settings isolate accounts, update payouts and revoke sessions', async () => {
  const handle = createLocalDemo();
  const login = async (password) => handle(request('', { login: 'vendor001', password }));
  const first = token(await login('vendor001'));
  const second = token(await login('vendor001'));
  const profile = (body, key = first) => handle(request('?profile', body, key));
  const info = await (await profile()).json();
  assert.equal(info.sessions.length, 2);
  assert.ok(!JSON.stringify(info).includes(second.split('=')[1]));
  const wallet = { network: 'TRC20', address: 'T' + 'a'.repeat(33) };
  assert.equal(
    (await profile({ action: 'wallet', wallet: { ...wallet, network: 'ERC20' } })).status,
    400,
  );
  assert.deepEqual((await (await profile({ action: 'wallet', wallet })).json()).wallet, wallet);
  const updated = { network: 'ERC20', address: '0x' + 'b'.repeat(40) };
  await profile({ action: 'wallet', wallet: updated });
  await profile({ action: 'revoke', id: info.sessions.find((s) => !s.current).id });
  assert.equal((await profile(undefined, second)).status, 403);
  const third = token(await login('vendor001'));
  const change = { action: 'password', old: 'vendor001', next: 'testPassword42' };
  assert.equal((await profile({ ...change, old: 'wrong' })).status, 400);
  assert.equal((await profile(change)).status, 200);
  assert.equal((await profile(undefined, third)).status, 403);
  assert.equal((await login('vendor001')).status, 401);
  const next = token(await login(change.next));
  assert.deepEqual((await (await profile(undefined, next)).json()).wallet, updated);
  assert.equal((await profile({ action: 'revoke', id: 'others' })).status, 200);
  assert.equal((await profile(undefined, next)).status, 403);
  assert.equal((await profile(undefined, token(await handle(request('', admin))))).status, 403);
});
