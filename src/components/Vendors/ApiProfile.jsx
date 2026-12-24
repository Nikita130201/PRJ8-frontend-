import { useEffect, useState } from 'react';
import { equipmentStatus } from '../../data/equipmentStatuses';
import Modal from '../Dashboard/Modal';
import './ApiProfile.scss';

const formatters = [4, 3].map(
  (digits) =>
    new Intl.NumberFormat('ru-RU', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }),
);
export function amount(value, rate = false) {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return '—';
  return formatters[rate ? 1 : 0].format(value);
}
export const vendorName = (v) => v.name?.trim() || 'Вендор #' + v.vendorId;

export async function readApi(path, params, signal) {
  const response = await fetch('/__vendor-page' + path + '?' + new URLSearchParams(params), {
    headers: { 'X-Vendor-View': 'read' },
    cache: 'no-store',
    signal,
  });
  if (!response.ok)
    throw new Error(
      {
        403: 'Войдите как администратор на localhost или 127.0.0.1.',
        503: 'Адрес API не настроен.',
        400: 'Проверьте параметры запроса.',
        404: 'Запись не найдена.',
      }[response.status] || 'API недоступен. Проверьте VPN и повторите запрос.',
    );
  return response.json();
}

function Details({ vendorId, tab }) {
  const [page, setPage] = useState(null);
  const [error, setError] = useState('');
  const [request, setRequest] = useState({});
  const [busy, setBusy] = useState(true);
  function load(params) {
    setError('');
    setBusy(true);
    setRequest(params);
  }
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      readApi('/' + tab, { vendorId, ...request }, controller.signal)
        .then((data) => {
          if (controller.signal.aborted) return;
          setPage((prev) =>
            request.cursor ? { ...data, entries: [...prev.entries, ...data.entries] } : data,
          );
          setBusy(false);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setError('Не удалось загрузить данные. Проверьте подключение к VPN.');
          setBusy(false);
        });
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [tab, vendorId, request]);
  return (
    <>
      {page && tab === 'contacts' && (
        <dl className="vendors__details">
          <dt>Телефон</dt>
          <dd>{page.phone || '—'}</dd>
          <dt>Почта</dt>
          <dd>{page.email || '—'}</dd>
          <dt>Telegram ID</dt>
          <dd>{page.telegramIds?.join(', ') || '—'}</dd>
        </dl>
      )}
      {page &&
        tab === 'history' &&
        (page.entries.length ? (
          <table aria-label="История баланса">
            <thead>
              <tr>
                <th>Дата и операция</th>
                <th>Изменение</th>
                <th>Баланс</th>
              </tr>
            </thead>
            <tbody>
              {page.entries.map((e) => (
                <tr key={e.id}>
                  <th scope="row">
                    {e.reason || 'Операция'}
                    <small>
                      {e.createdAtUtc
                        ? new Date(e.createdAtUtc).toLocaleString('ru-RU', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })
                        : '—'}
                    </small>
                  </th>
                  <td data-label="Изменение">
                    {Number(e.amount) > 0 ? '+' : ''}
                    {amount(e.amount)}
                  </td>
                  <td data-label="Баланс">{amount(e.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Операций пока нет.</p>
        ))}
      {busy && <p role="status">Загрузка…</p>}
      {error && (
        <>
          <p role="alert">{error}</p>
          <button onClick={() => load({ ...request })}>Повторить</button>
        </>
      )}
      {!busy && !error && page?.nextCursor && (
        <button onClick={() => load({ cursor: page.nextCursor })}>Показать ещё</button>
      )}
    </>
  );
}

function Equipment({ items }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const rows = items.map((item) => ({ ...item, status: equipmentStatus(item.equipmentStatus) }));
  const options = new Map(rows.map(({ status }) => [status.code.toLowerCase(), status]));
  const number = query.trim().replace(/^#/, '').toLowerCase();
  const visible = rows.filter(
    ({ equipmentId, status }) =>
      String(equipmentId).toLowerCase().includes(number) &&
      (filter === 'all' || filter === 'code:' + status.code.toLowerCase()),
  );
  const count = (state) => rows.filter((row) => row.status.state === state).length;
  return (
    <>
      <div className="api-profile__counts">
        <span>
          Всего <b>{rows.length}</b>
        </span>
        <span>
          В работе <b>{count('working')}</b>
        </span>
        <span>
          Остановлено <b>{count('stopped')}</b>
        </span>
      </div>
      <div className="api-profile__filters">
        <input
          className="api-profile__search"
          type="search"
          aria-label="Поиск по номеру устройства"
          placeholder="Номер устройства"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Статус устройства"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">Все статусы</option>
          {[...options].map(([key, status]) => (
            <option key={key} value={'code:' + key}>
              {status.label}
              {key ? ' · ' + key : ''}
            </option>
          ))}
        </select>
      </div>
      {!visible.length ? (
        <p role="status">
          Устройства не найдены.{' '}
          <button
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
          >
            Сбросить фильтры
          </button>
        </p>
      ) : (
        <table className="api-profile__equipment" aria-label="Оборудование">
          <thead>
            <tr>
              <th>Устройство</th>
              <th>Принадлежность</th>
              <th>Статус</th>
              <th>Ставка</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(({ equipmentId, paymentRate, status }) => (
              <tr key={equipmentId}>
                <th scope="row">#{equipmentId}</th>
                <td data-label="Принадлежность">{status.owner}</td>
                <td data-label="Статус">
                  <details>
                    <summary
                      className={'api-profile__status api-profile__status--' + status.state}
                      title={status.detail}
                    >
                      {status.label} {status.code && <code>{status.code}</code>}
                    </summary>
                    <small>{status.detail}</small>
                  </details>
                </td>
                <td data-label="Ставка">{amount(paymentRate, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

const tabs = [
  ['devices', 'Оборудование'],
  ['contacts', 'Контакты'],
  ['history', 'История баланса'],
];
export default function ApiProfile({ vendor: v, close }) {
  const [tab, setTab] = useState('devices');
  return (
    <Modal title={vendorName(v)} onClose={close}>
      <div className="api-profile">
        <small>VB-{v.vendorId} · Только чтение</small>
        <div className="api-profile__summary">
          <div>
            Баланс<strong>{amount(v.balance)}</strong>
          </div>
          <div>
            Общая ставка<strong>{amount(v.totalPaymentRate, true)}</strong>
          </div>
        </div>
        <div className="api-profile__tabs">
          {tabs.map(([id, label]) => (
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        {tab !== 'devices' ? (
          <Details key={tab} vendorId={v.vendorId} tab={tab} />
        ) : !v.equipment.length ? (
          <p>Нет подключённых устройств.</p>
        ) : (
          <Equipment items={v.equipment} />
        )}
      </div>
    </Modal>
  );
}
