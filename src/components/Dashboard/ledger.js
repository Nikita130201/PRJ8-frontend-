// Use calendar days in the browser's time zone, including across DST changes.
export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function shiftDay(day, offset) {
  const date = new Date(day + 'T12:00:00');
  date.setDate(date.getDate() + offset);
  return localDay(date);
}

export function dateLabel(day, options = { day: 'numeric', month: 'long' }) {
  return new Date(day + 'T12:00:00').toLocaleDateString('ru-RU', options);
}

const formatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const money = (cents) => formatter.format(cents / 100);

// All amounts in the ledger are integer hundredths of one USDT.
export function createLedger(devices, start, today, withdrawals) {
  const credits = [];
  const transactions = [];
  const first = new Date(start + 'T12:00:00');
  first.setMonth(first.getMonth() - 2, 1);
  for (let day = localDay(first); day <= today; day = shiftDay(day, 1)) {
    const index = Math.floor(Date.parse(day) / 86400000);
    const lines = devices
      .filter((device) => device.connected <= day)
      .map(({ id, online, rate }, i) => {
        const downtime =
          !online && day >= start ? 24 : (index + i * 3) % 5 === 0 ? 2 + ((index + i) % 10) : 0;
        return { id, downtime, rate, amount: Math.round((rate * 100 * (24 - downtime)) / 24) };
      });
    const credit = { day, lines, amount: lines.reduce((sum, line) => sum + line.amount, 0) };
    credits.push(credit);
    if (!devices.length) continue;
    transactions.push(credit);
    if (day.endsWith('-15')) transactions.push({ day, amount: -25000 });
  }
  transactions.push(...withdrawals);
  transactions.reverse().sort((a, b) => b.day.localeCompare(a.day));
  return {
    credits,
    transactions,
    balance: transactions.reduce((sum, item) => sum + item.amount, 0),
  };
}

export function deviceHistory(credits, id, downtime) {
  return credits
    .flatMap(({ day, lines }) => {
      const line = lines.find((item) => item.id === id);
      if (!line || (downtime && !line.downtime)) return [];
      return [{ day, value: downtime ? line.downtime : line.amount }];
    })
    .reverse();
}
