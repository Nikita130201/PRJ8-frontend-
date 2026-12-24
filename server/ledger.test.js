import test from 'node:test';
import assert from 'node:assert/strict';
import { demoPartner } from './demoPartner.js';
import { createLedger, shiftDay, deviceHistory } from '../src/components/Dashboard/ledger.js';

const start = '2026-12-31';
const devices = demoPartner.devices.map((d) => ({ ...d, connected: shiftDay(start, -d.age) }));

test('calendar covers full previous months and midnight without changing past amounts', () => {
  const ledger = createLedger(devices, start, start, []);
  const next = createLedger(devices, start, '2027-01-01', []);
  assert.equal(ledger.credits.length, 92);
  assert.equal(ledger.credits[0].day, '2026-10-01');
  assert.deepEqual(next.credits.slice(0, -1), ledger.credits);
  assert.equal(shiftDay('2024-03-01', -1), '2024-02-29');
});

test('daily totals include downtime and withdrawals only reduce the balance', () => {
  const ledger = createLedger(devices, start, start, []);
  const withdrawal = { day: start, amount: -1050 };
  const updated = createLedger(devices, start, start, [withdrawal]);
  assert.equal(updated.balance, ledger.balance - 1050);
  assert.equal(updated.transactions[0], withdrawal);
  assert.deepEqual(ledger.credits, updated.credits);
  for (const credit of ledger.credits) {
    assert.equal(
      credit.amount,
      credit.lines.reduce((sum, line) => sum + line.amount, 0),
    );
    assert(
      credit.lines.every((line) => devices.find((d) => d.id === line.id).connected <= credit.day),
    );
  }
  const offline = ledger.credits.at(-1).lines.find((line) => line.id === 'VB-003');
  assert.equal(offline.downtime, 24);
  assert.equal(offline.amount, 0);
});

test('device history keeps individual daily amounts and only nonzero downtime', () => {
  const credits = [
    {
      day: '2026-01-01',
      lines: [
        { id: 'a', amount: 12, downtime: 0 },
        { id: 'b', amount: 42, downtime: 12 },
      ],
    },
    { day: '2026-01-02', lines: [{ id: 'a', amount: 0, downtime: 24 }] },
  ];
  assert.deepEqual(deviceHistory(credits, 'a', false), [
    { day: '2026-01-02', value: 0 },
    { day: '2026-01-01', value: 12 },
  ]);
  assert.deepEqual(deviceHistory(credits, 'a', true), [{ day: '2026-01-02', value: 24 }]);
  assert.deepEqual(deviceHistory(credits, 'missing', true), []);
});
