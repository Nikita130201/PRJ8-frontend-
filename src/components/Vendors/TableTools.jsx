import { demoNotice } from '../../demo/request';
import { useState } from 'react';
import { date } from './Overview';

const actions = {
  create: 'Создание',
  edit: 'Изменение данных',
  block: 'Блокировка',
  unblock: 'Разблокировка',
  reset: 'Сброс пароля',
  archive: 'В архив',
  restore: 'Восстановление',
};

export function PagedRows({ rows, children }) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const pages = Math.ceil(rows.length / size);
  const current = Math.min(page, pages);
  if (!rows.length) return <p role="status">Нет записей для отображения.</p>;
  const start = (current - 1) * size;
  return (
    <>
      {children(rows.slice(start, start + size))}
      <div className="vendors__pages">
        <label>
          На странице
          <select
            value={size}
            onChange={(event) => {
              setSize(Number(event.target.value));
              setPage(1);
            }}
          >
            {[10, 25, 50].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <div>
          <button disabled={current === 1} onClick={() => setPage(current - 1)}>
            Назад
          </button>
          <span aria-live="polite">
            {current} из {pages}
          </span>
          <button disabled={current === pages} onClick={() => setPage(current + 1)}>
            Далее
          </button>
        </div>
      </div>
    </>
  );
}

export function Audit({ events }) {
  const [query, setQuery] = useState('');
  const filtered = events.filter((e) =>
    [e.actor, e.login, actions[e.action], 'VB-' + e.vendorId].some((s) =>
      s.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  return (
    <section className="dashboard__panel vendors">
      <h2>
        История изменений <span>{events.length}</span>
      </h2>
      <p>Действия администратора. {demoNotice}</p>
      <input
        type="search"
        aria-label="Поиск по журналу"
        placeholder="Действие, логин или номер вендора"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <PagedRows key={query} rows={filtered}>
        {(items) => (
          <table aria-label="Журнал действий">
            <thead>
              <tr>
                <th>Время</th>
                <th>Действие</th>
                <th>Вендор</th>
                <th>Исполнитель</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id}>
                  <td data-label="Время">{date(e.at)}</td>
                  <td data-label="Действие">{actions[e.action]}</td>
                  <td data-label="Вендор">
                    {e.login} · VB-{e.vendorId}
                  </td>
                  <td data-label="Исполнитель">{e.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </PagedRows>
    </section>
  );
}

export function compareVendors(sort) {
  const [key, direction] = sort.split(':');
  const sign = direction === 'asc' ? 1 : -1;
  return (a, b) => {
    if (key === 'lastLogin' && Boolean(a[key]) !== Boolean(b[key])) return a[key] ? -1 : 1;
    const difference =
      key === 'name' ? a.name.localeCompare(b.name, 'ru', { numeric: true }) : a[key] - b[key];
    return sign * (difference || a.id - b.id);
  };
}
