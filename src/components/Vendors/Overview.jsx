import { demoNotice } from '../../demo/request';
const metrics = [
  ['all', 'Всего вендоров'],
  ['active', 'Активные'],
  ['blocked', 'Заблокированы'],
];

export function Status({ vendor }) {
  return (
    <span className={'vendors__status' + (vendor.blocked ? ' vendors__status--blocked' : '')}>
      {vendor.blocked ? 'Заблокирован' : 'Активен'}
    </span>
  );
}

export function date(value) {
  return value
    ? new Date(value).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Ещё не входил';
}

export function Profile({ vendor: v, select, hasPassword }) {
  const access = v.blocked ? 'unblock' : 'block';
  return (
    <>
      <div className="vendors__identity">
        <strong>{v.name}</strong>
        {v.archivedAt ? <span>В архиве</span> : <Status vendor={v} />}
      </div>
      <dl className="vendors__details">
        <dt>Номер</dt>
        <dd>VB-{v.id}</dd>
        <dt>Логин</dt>
        <dd>{v.login}</dd>
        <dt>Telegram ID</dt>
        <dd>{v.telegram}</dd>
        {v.archivedAt && (
          <>
            <dt>В архиве с</dt>
            <dd>{date(v.archivedAt)}</dd>
          </>
        )}
        <dt>Регистрация</dt>
        <dd>{date(v.createdAt)}</dd>
        <dt>Последний вход</dt>
        <dd>{date(v.lastLogin)}</dd>
      </dl>
      <small>Комментарий администратора</small>
      <p className="vendors__target">{v.note || 'Комментария пока нет.'}</p>
      <small>Баланс и оборудование появятся после подключения API.</small>
      <div className="vendors__controls">
        {v.archivedAt ? (
          <button className="dashboard__primary" onClick={() => select('restore')}>
            Восстановить
          </button>
        ) : (
          <>
            <button className="dashboard__primary" onClick={() => select('edit')}>
              Редактировать
            </button>
            <button onClick={() => select(access)}>
              {v.blocked ? 'Разблокировать' : 'Заблокировать'}
            </button>
            {hasPassword && <button onClick={() => select('show')}>Показать пароль</button>}
            <button onClick={() => select('reset')}>Сбросить пароль</button>
            <button className="vendors__delete" onClick={() => select('archive')}>
              В архив
            </button>
          </>
        )}
      </div>
    </>
  );
}

export default function Overview({ rows }) {
  const blocked = rows.filter((v) => v.blocked).length;
  const counts = { all: rows.length, active: rows.length - blocked, blocked };
  return (
    <>
      <div className="vendors__metrics">
        {metrics.map(([key, label]) => (
          <a
            key={key}
            href={key === 'all' ? '#vendors' : '#vendors/' + key}
            className={'dashboard__panel vendors__metric vendors__metric--' + key}
          >
            {label}
            <strong>{counts[key]}</strong>
          </a>
        ))}
      </div>
      <section className="dashboard__panel vendors">
        <div className="dashboard__line">
          <h2>Последние регистрации</h2>
          <a href="#vendors">Все вендоры →</a>
        </div>
        {rows.slice(0, 5).map((v) => (
          <a key={v.id} className="vendors__recent" href={'#vendors/' + v.id}>
            <span>
              <strong>{v.name}</strong>
              <small>
                VB-{v.id} · {v.login}
              </small>
            </span>
            <time>{date(v.createdAt)}</time>
            {v.archivedAt ? <span>В архиве</span> : <Status vendor={v} />}
          </a>
        ))}
        {!rows.length && <p>Пока нет зарегистрированных вендоров.</p>}
        <p>{demoNotice}</p>
      </section>
    </>
  );
}
