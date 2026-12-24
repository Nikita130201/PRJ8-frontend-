import { profile } from '../../demo/request';
import { useEffect, useRef, useState } from 'react';
import { dateLabel, money } from './ledger';
import Modal from './Modal';
import './Finance.scss';

function Details({ entry, onClose }) {
  const debit = entry.amount < 0;
  return (
    <Modal title={debit ? 'Снятие с баланса' : 'Начисление за день'} onClose={onClose}>
      <p>{dateLabel(entry.day, { dateStyle: 'long' })}</p>
      {entry.lines?.map((line) => (
        <div className="dashboard__row" key={line.id}>
          <div>
            <strong>{line.id}</strong>
            <small>
              {line.rate} USDT/день ·{' '}
              {line.downtime ? 'Простой ' + line.downtime + ' ч' : 'Без простоя'}
            </small>
          </div>
          <strong>{money(line.amount)} USDT</strong>
        </div>
      ))}
      <div className="dashboard__row">
        Итого <strong>{money(entry.amount)} USDT</strong>
      </div>
      <p>
        {debit
          ? 'Демонстрационное списание. Реального перевода нет.'
          : 'За каждый час простоя вычитается 1/24 дневной ставки. Расчёт демонстрационный.'}
      </p>
    </Modal>
  );
}

function Withdrawal({ balance, onClose, onSubmit }) {
  const [destination, setDestination] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    profile()
      .then((data) => {
        if (active) setDestination(data);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const [amount, setAmount] = useState('');
  const cents = Math.round(Number(amount.replace(',', '.')) * 100);
  const valid =
    Boolean(destination?.wallet) &&
    /^\d+([.,]\d{1,2})?$/.test(amount) &&
    cents > 0 &&
    cents <= balance;
  return (
    <Modal title="Запросить вывод" onClose={onClose}>
      <p>
        Доступно {money(balance)} USDT. Сумма спишется только с демобаланса. Реального перевода не
        будет.
      </p>
      {error ? (
        <p role="alert">Не удалось проверить реквизиты. Откройте настройки профиля.</p>
      ) : !destination ? (
        <p>Загружаем реквизиты…</p>
      ) : destination.wallet ? (
        <p className="finance__destination">
          USDT · {destination.wallet.network}
          <br />
          {destination.wallet.address}
        </p>
      ) : (
        <p>
          Кошелёк не добавлен.{' '}
          <a href="#settings" onClick={onClose}>
            Добавить реквизиты
          </a>
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSubmit(cents);
        }}
      >
        <label>
          Сумма, USDT
          <input
            required
            inputMode="decimal"
            placeholder="0,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        {amount && !valid && (
          <span role="alert">
            Укажите сумму от 0,01 до {money(balance)} с точностью до двух знаков.
          </span>
        )}
        <div className="dashboard__line">
          <button className="dashboard__primary" disabled={!valid}>
            Подтвердить
          </button>
          <button type="button" onClick={onClose}>
            Отменить
          </button>
        </div>
      </form>
    </Modal>
  );
}

function History({ transactions, today, show }) {
  const months = [...new Set(transactions.map((item) => item.day.slice(0, 7)))];
  const [month, setMonth] = useState(months[0]);
  if (!transactions.length) return <p id="history">Операций пока нет.</p>;
  return (
    <div id="history" className="finance__history">
      <label>
        Месяц
        <select value={month} onChange={(e) => setMonth(e.target.value)}>
          {months.map((value) => (
            <option key={value} value={value}>
              {dateLabel(value + '-01', { month: 'long', year: 'numeric' })}
            </option>
          ))}
        </select>
      </label>
      {transactions
        .filter((item) => item.day.startsWith(month))
        .map((item, i) => (
          <div
            className="finance__transaction"
            key={i}
            aria-current={item.day === today ? 'date' : undefined}
          >
            <div>
              {dateLabel(item.day)}
              {item.day === today && <small>Сегодня</small>}
              {item.amount < 0 && <small>Снятие с баланса</small>}
            </div>
            <strong className={item.amount < 0 ? 'finance__debit' : 'dashboard__online'}>
              {item.amount > 0 ? '+' : ''}
              {money(item.amount)} USDT
            </strong>
            <button onClick={() => show(item)}>Детальнее</button>
          </div>
        ))}
    </div>
  );
}

function Statistics({ credits, today, show }) {
  const [period, setPeriod] = useState(14);
  const recent = credits.slice(-period);
  const peak = Math.max(1, ...recent.map((item) => item.amount));
  const chart = useRef(null);
  useEffect(() => {
    chart.current.scrollLeft = chart.current.scrollWidth;
  }, [period, today]);
  return (
    <section className="dashboard__panel finance">
      <div className="dashboard__line">
        <h2>Статистика</h2>
        <div className="dashboard__period" role="group" aria-label="Период">
          {[14, 28].map((days) => (
            <button key={days} aria-pressed={period === days} onClick={() => setPeriod(days)}>
              {days} дней
            </button>
          ))}
        </div>
      </div>
      <p>
        {dateLabel(recent[0].day)} — {dateLabel(today, { dateStyle: 'long' })} · Начислено{' '}
        {money(recent.reduce((sum, item) => sum + item.amount, 0))} USDT
      </p>
      <div className="finance__scroll" ref={chart}>
        <ol className="finance__chart">
          {recent.map((item) => {
            const label = dateLabel(item.day) + ', ' + money(item.amount) + ' USDT';
            return (
              <li key={item.day}>
                <button
                  aria-label={label}
                  title={label}
                  aria-current={item.day === today ? 'date' : undefined}
                  onClick={() => show(item)}
                >
                  <span>{Math.round(item.amount / 100)}</span>
                  <span
                    className="finance__bar"
                    style={{ height: (item.amount / peak) * 70 + '%' }}
                  />
                  <span>{item.day.slice(-2)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="finance__legend">Сегодня · Нажмите на столбец для детализации</div>
    </section>
  );
}

export default function Finance({ ledger, today, append }) {
  const [history, setHistory] = useState(false);
  const [withdraw, setWithdraw] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  function submit(amount) {
    append('withdrawals', { day: today, amount: -amount });
    setWithdraw(false);
    setNotice('С демобаланса списано ' + money(amount) + ' USDT.');
    setHistory(true);
  }
  return (
    <>
      <section className="dashboard__panel finance finance--wallet">
        <h2>Баланс</h2>
        <div className="dashboard__amount">
          {money(ledger.balance)} <span>USDT</span>
        </div>
        <div className="finance__actions">
          <button
            className="dashboard__primary"
            disabled={ledger.balance === 0}
            onClick={() => setWithdraw(true)}
          >
            Запросить вывод
          </button>
          <button
            aria-expanded={history}
            aria-controls="history"
            onClick={() => setHistory(!history)}
          >
            История баланса
            <svg
              className="finance__chevron"
              width="18"
              height="18"
              viewBox="0 0 18 18"
              aria-hidden="true"
            >
              <path
                d="M4 6.5 9 11.5 14 6.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        {notice && <p role="status">{notice}</p>}
        {history && (
          <History
            key={ledger.transactions.length}
            transactions={ledger.transactions}
            show={setSelected}
            today={today}
          />
        )}
      </section>
      <Statistics credits={ledger.credits} today={today} show={setSelected} />
      {selected && <Details entry={selected} onClose={() => setSelected(null)} />}
      {withdraw && (
        <Withdrawal balance={ledger.balance} onClose={() => setWithdraw(false)} onSubmit={submit} />
      )}
    </>
  );
}
