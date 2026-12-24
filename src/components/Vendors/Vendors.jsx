import { demoRequest, demoNotice } from '../../demo/request';
import { useEffect, useState } from 'react';
import Modal from '../Dashboard/Modal';
import Overview, { Profile, Status, date } from './Overview';
import { Audit, PagedRows, compareVendors } from './TableTools';
import './Vendors.scss';

const endpoint = '/.netlify/functions/session?vendors';

const confirmations = {
  block: ['Заблокировать', 'Все сеансы вендора завершатся. До разблокировки он не сможет войти.'],
  unblock: ['Разблокировать', 'Вендор снова сможет войти с текущим паролем.'],
  archive: [
    'В архив',
    'Все сеансы завершатся. Вендор не сможет войти, пока запись находится в архиве. Логин и Telegram ID сохранятся.',
  ],
  restore: ['Восстановить', 'Вернуть запись в список вендоров с прежним паролем?'],
  reset: [
    'Сбросить пароль',
    'Старый пароль перестанет работать. Все сеансы завершатся. Вы получите новый пароль.',
  ],
};
function VendorDialog({ action, vendor, password, close, issued, removed, updated, select }) {
  const editing = action === 'edit';
  const [label, description] = confirmations[action] || [];
  const archiving = action === 'archive';
  const creating = action === 'create';
  const [result, setResult] = useState(action === 'show' ? { vendor, password } : null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copy, setCopy] = useState('');
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const url = creating
        ? endpoint
        : endpoint + '&id=' + vendor.id + (archiving ? '' : '&action=' + action);
      const response = await demoRequest(url, {
        method: archiving ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: creating || editing ? JSON.stringify(fields) : undefined,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Не удалось выполнить действие. Проверьте вход.');
        return;
      }
      if (archiving || action === 'restore') {
        removed(vendor.id);
        close();
        return;
      }
      if (!data.password) {
        updated(data.vendor);
        close();
        return;
      }
      setResult(data);
      issued(data, creating);
    } catch {
      setError('Не удалось получить ответ сервера. Проверьте список вендоров.');
    } finally {
      setBusy(false);
    }
  }
  async function copyCredentials() {
    try {
      await navigator.clipboard.writeText(
        'Логин: ' + result.vendor.login + '\nПароль: ' + result.password,
      );
      setCopy('Скопировано');
    } catch {
      setCopy('Выделите и скопируйте данные вручную.');
    }
  }
  if (action === 'profile')
    return (
      <Modal title="Карточка вендора" onClose={close}>
        <Profile vendor={vendor} select={select} hasPassword={Boolean(password)} />
      </Modal>
    );
  const title = creating ? 'Новый вендор' : editing ? 'Редактировать вендора' : label + '?';
  return (
    <Modal
      title={result ? (creating ? 'Вендор создан' : 'Данные для входа') : title}
      onClose={() => {
        if (!busy) close();
      }}
    >
      {result ? (
        <div className="vendors__result">
          <p>
            Профиль VB-{result.vendor.id}. Пароль можно посмотреть до обновления страницы или выхода
            из раздела «Вендоры».
          </p>
          <label>
            Логин
            <input readOnly value={result.vendor.login} />
          </label>
          <label>
            Пароль
            <input readOnly value={result.password} />
          </label>
          <button className="dashboard__primary" onClick={copyCredentials}>
            Скопировать данные
          </button>
          {copy && <small role="status">{copy}</small>}
          <button onClick={close}>Готово</button>
        </div>
      ) : label ? (
        <form onSubmit={submit}>
          <p className="vendors__target">
            {vendor.name} · {vendor.login} · VB-{vendor.id}
          </p>
          <span>
            {description}{' '}
            {action === 'restore' &&
              (vendor.blocked ? 'Вендор останется заблокированным.' : 'Вендор снова сможет войти.')}
          </span>
          {error && <span role="alert">{error}</span>}
          <div className="dashboard__line">
            <button type="button" disabled={busy} onClick={close}>
              Отмена
            </button>
            <button
              disabled={busy}
              className={archiving ? 'vendors__danger' : 'dashboard__primary'}
            >
              {label}
            </button>
          </div>
        </form>
      ) : (
        <>
          <p>
            {editing
              ? 'Номер и пароль останутся прежними.'
              : 'Используйте вымышленные данные. Пароль создадим автоматически.'}
          </p>
          <form onSubmit={submit} autoComplete="off">
            <label>
              Имя и фамилия
              <input
                name="name"
                defaultValue={vendor?.name}
                required
                maxLength={80}
                placeholder="Иван Петров"
              />
            </label>
            <label>
              Telegram ID
              <input
                name="telegram"
                defaultValue={vendor?.telegram}
                required
                inputMode="numeric"
                pattern="[1-9][0-9]{0,17}"
                placeholder="123456789"
              />
              <small>Числовой ID без @</small>
            </label>
            <label>
              Логин
              <input
                name="login"
                defaultValue={vendor?.login}
                required
                minLength={3}
                maxLength={32}
                placeholder="vendor003"
                autoCapitalize="none"
              />
              <small>От 3 до 32 символов. Латиница, цифры, точка, дефис или подчёркивание.</small>
            </label>
            <label>
              Комментарий администратора
              <textarea
                name="note"
                maxLength={500}
                defaultValue={vendor?.note}
                rows={2}
                placeholder="Виден только администратору"
              />
            </label>
            {error && <span role="alert">{error}</span>}
            <button disabled={busy} className="dashboard__primary">
              {busy ? 'Сохраняем…' : editing ? 'Сохранить' : 'Создать вендора'}
            </button>
          </form>
        </>
      )}
    </Modal>
  );
}

export default function Vendors({ view, filter }) {
  const archive = view === 'archive';
  const [sort, setSort] = useState(archive ? 'archivedAt:desc' : 'createdAt:desc');
  const [notice, setNotice] = useState('');
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const [dialog, setDialog] = useState(null);
  // Only keep credentials issued in this mounted view. Never persist them.
  const [passwords, setPasswords] = useState({});
  const [search, setSearch] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    demoRequest(endpoint + '&view=' + view, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(setRows)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [view]);
  useEffect(() => {
    if (view !== 'vendors' || !rows || !filter || !/^\d+$/.test(filter)) return;
    const vendor = rows.find((v) => String(v.id) === filter);
    if (vendor) setDialog({ action: 'profile', vendor });
    window.location.replace('#vendors');
  }, [view, filter, rows]);
  if (failed) return <p role="alert">Не удалось загрузить данные. Обновите страницу.</p>;
  if (!rows) return <p>Загружаем данные…</p>;
  if (view === 'audit') return <Audit events={rows} />;
  if (view === 'overview') return <Overview rows={rows} />;
  const status = !archive && ['blocked', 'active'].includes(filter) ? filter : 'all';
  const query = search.trim().toLowerCase();
  const filtered = rows.filter(
    (v) =>
      (status === 'all' || v.blocked === (status === 'blocked')) &&
      [v.name, v.login, v.telegram, 'VB-' + v.id].some((value) =>
        value.toLowerCase().includes(query),
      ),
  );
  return (
    <section className="dashboard__panel vendors">
      <div className="dashboard__line">
        <h2>
          {archive ? 'В архиве' : 'Учётные записи'} <span>{rows.length}</span>
        </h2>
        {!archive && (
          <button className="dashboard__primary" onClick={() => setDialog({ action: 'create' })}>
            + Добавить вендора
          </button>
        )}
      </div>
      <p>
        {archive
          ? 'Нажмите на имя, чтобы восстановить запись.'
          : 'Нажмите на имя, чтобы открыть карточку и управлять доступом..'}{' '}
        {demoNotice}
      </p>
      {notice && <p role="status">{notice}</p>}
      <div className="vendors__filters">
        {!archive && (
          <select
            aria-label="Статус доступа"
            value={status}
            onChange={(event) => {
              window.location.hash =
                event.target.value === 'all' ? 'vendors' : 'vendors/' + event.target.value;
            }}
          >
            <option value="all">Все статусы</option>
            <option value="active">Активные</option>
            <option value="blocked">Заблокированные</option>
          </select>
        )}
        <input
          type="search"
          aria-label="Поиск вендоров"
          placeholder="Имя, логин, номер или Telegram ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="vendors__sort">
        <span>Найдено {filtered.length}</span>
        <select aria-label="Сортировка" value={sort} onChange={(e) => setSort(e.target.value)}>
          {archive && <option value="archivedAt:desc">Недавно в архиве</option>}
          <option value="createdAt:desc">Сначала новые</option>
          <option value="createdAt:asc">Сначала ранние</option>
          <option value="name:asc">Имя от А до Я</option>
          <option value="name:desc">Имя от Я до А</option>
          <option value="id:asc">Номер по возрастанию</option>
          <option value="id:desc">Номер по убыванию</option>
          <option value="lastLogin:desc">Недавно входили</option>
          <option value="lastLogin:asc">Давно входили</option>
        </select>
      </div>
      <PagedRows
        key={JSON.stringify([query, status, sort])}
        rows={filtered.sort(compareVendors(sort))}
      >
        {(items) => (
          <table aria-label="Вендоры">
            <thead>
              <tr>
                <th>Вендор</th>
                <th>Логин</th>
                <th>Telegram ID</th>
                <th>{archive ? 'В архиве с' : 'Доступ'}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((v) => (
                <tr key={v.id}>
                  <th scope="row">
                    <button
                      className="vendors__name"
                      onClick={() => setDialog({ action: 'profile', vendor: v })}
                    >
                      {v.name}
                    </button>
                    <small>VB-{v.id}</small>
                  </th>
                  <td data-label="Логин">{v.login}</td>
                  <td data-label="Telegram ID">{v.telegram}</td>
                  <td data-label={archive ? 'В архиве с' : 'Доступ'}>
                    {archive ? date(v.archivedAt) : <Status vendor={v} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </PagedRows>
      {dialog && (
        <VendorDialog
          key={dialog.action}
          {...dialog}
          select={(action) => setDialog({ ...dialog, action })}
          updated={(vendor) =>
            setRows((prev) => prev.map((row) => (row.id === vendor.id ? vendor : row)))
          }
          password={passwords[dialog.vendor?.id]}
          close={() => setDialog(null)}
          issued={({ vendor, password }, created) => {
            setPasswords((prev) => ({ ...prev, [vendor.id]: password }));
            if (created) {
              setRows((prev) => [vendor, ...prev]);
              setNotice('');
              setSort('createdAt:desc');
              setSearch('');
              if (status !== 'all') window.location.hash = 'vendors';
            }
          }}
          removed={(id) => {
            setNotice('VB-' + id + (archive ? ' восстановлен.' : ' перемещён в архив.'));
            setRows((prev) => prev.filter((row) => row.id !== id));
            setPasswords((prev) => {
              const next = { ...prev };
              delete next[id];
              return next;
            });
          }}
        />
      )}
    </section>
  );
}
