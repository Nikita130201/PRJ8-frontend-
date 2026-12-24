import test from 'node:test';
import assert from 'node:assert/strict';
import { vendorReader } from './vendorReader.js';

test('only same-origin loopback admin reads the fixed vendor page, without contact details', async () => {
  const calls = [];
  const read = vendorReader(
    async (r) => Response.json({ admin: r.headers.get('cookie') === 'ok' }),
    'http://example.test/api/',
    async (url, options) => {
      calls.push({ url: String(url), options });
      return Response.json({
        totalCount: 1,
        vendors: [
          {
            vendorId: 5,
            phone: 'private',
            telegramIds: [456],
            balance: '0.0325',
            equipment: [{ equipmentId: 2, serialNumber: 'private', vendor: { phone: 'private' } }],
          },
        ],
      });
    },
  );
  const request = (
    query,
    method = 'GET',
    cookie = 'ok',
    address = '127.0.0.1',
    site = 'same-origin',
  ) =>
    read(
      new Request('http://localhost/' + query, {
        method,
        headers: {
          host: 'localhost:5173',
          cookie,
          'sec-fetch-site': site,
          'x-vendor-view': 'read',
        },
      }),
      address,
    );
  for (const method of ['POST', 'PATCH', 'DELETE', 'PUT'])
    assert.equal((await request('', method)).status, 405);
  for (const path of ['?url=other', '?vendorId=123&vendorId=456', '?page=0', 'vendors/addVendor'])
    assert.equal((await request(path)).status, 400);
  assert.equal((await request('', 'GET', 'guest')).status, 403);
  assert.equal((await request('', 'GET', 'ok', '192.0.2.1')).status, 403);
  assert.equal((await request('', 'GET', 'ok', '127.0.0.1', 'cross-site')).status, 403);
  assert.equal(calls.length, 0);
  const res = await request('?page=1&vendorId=5');
  assert.equal(res.status, 200);
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    'http://example.test/api/vendors/getVendorsPage?page=1&pageSize=10&vendorId=5',
  );
  assert.equal(calls[0].options.method, 'GET');
  assert.equal(calls[0].options.redirect, 'error');
  const row = (await res.json()).vendors[0];
  assert.deepEqual(row, {
    vendorId: 5,
    name: '',
    balance: '0.0325',
    equipment: [{ equipmentId: 2 }],
  });
});

test('contacts and history are scoped to one vendor and have restricted fields', async () => {
  const calls = [];
  const read = vendorReader(
    async () => Response.json({ admin: true }),
    'http://example.test/api/',
    async (url, options) => {
      calls.push(url);
      assert.equal(options.method, 'GET');
      if (url.pathname.endsWith('getBalanceHistory'))
        return Response.json({
          entries: [{ id: 'one', amount: 2, reason: 'demo', private: true }],
          nextCursor: 'abc',
        });
      return Response.json({
        vendors: [
          { vendorId: 7, phone: 'other' },
          {
            vendorId: 5,
            phone: 'demo',
            telegramIds: [123],
            email: 'demo@example.test',
            address: 'hidden',
          },
        ],
      });
    },
  );
  const get = (path) =>
    read(
      new Request('http://localhost/' + path, {
        headers: { host: 'localhost', 'sec-fetch-site': 'same-origin', 'x-vendor-view': 'read' },
      }),
      '127.0.0.1',
    );
  for (const path of [
    'contacts',
    'history',
    'history?vendorId=5&limit=100',
    'contacts?vendorId=5&page=1',
    'history?vendorId=0',
  ])
    assert.equal((await get(path)).status, 400);
  assert.equal(calls.length, 0);
  assert.deepEqual(await (await get('contacts?vendorId=5')).json(), {
    phone: 'demo',
    email: 'demo@example.test',
    telegramIds: [123],
  });
  assert.equal((await get('contacts?vendorId=9')).status, 404);
  assert.deepEqual(await (await get('history?vendorId=5&cursor=a%2Bb%3D')).json(), {
    entries: [{ id: 'one', amount: 2, reason: 'demo' }],
    nextCursor: 'abc',
  });
  assert.equal(
    calls.at(-1).href,
    'http://example.test/api/vendors/getBalanceHistory?id=5&limit=10&cursor=a%2Bb%3D',
  );
});
