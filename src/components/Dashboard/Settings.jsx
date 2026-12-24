import { useEffect, useState } from 'react';
import { profile } from '../../demo/request';
import { networks, validWallet } from '../../data/wallet';
import Modal from './Modal';
import './Settings.scss';

function Edit({ wallet, password, close, save }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (password && fields.next !== fields.repeat) return setError('Пароли не совпадают.');
    if (!password && !validWallet(fields.network, fields.address.trim()))
      return setError('Проверьте сеть и формат адреса.');
    setBusy(true);
    try {
      await save(
        password
          ? { action: 'password', old: fields.old, next: fields.next }
          : {
              action: 'wallet',
              wallet: { network: fields.network, address: fields.address.trim() },
            },
      );
      close();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={password ? 'Смена пароля' : 'Реквизиты для выплат'} onClose={close}>
      <p>Демоверсия. Используйте только тестовые данные.</p>
      <form onSubmit={submit}>
        {password ? (
          <>
            <label>
              Текущий пароль
              <input
                name="old"
                type="password"
                autoComplete="current-password"
                maxLength={128}
                required
              />
            </label>
            <label>
              Новый пароль
              <input
                name="next"
                type="password"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
              <small>Не менее 8 символов</small>
            </label>
            <label>
              Повторите пароль
              <input
                name="repeat"
                type="password"
                autoComplete="new-password"
                maxLength={128}
                required
              />
            </label>
            <small>После смены пароля остальные сеансы завершатся.</small>
          </>
        ) : (
          <>
            <label>
              Сеть USDT
              <select name="network" defaultValue={wallet?.network || ''} required>
                <option disabled value="">
                  Выберите сеть
                </option>
                {networks.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Адрес кошелька
              <input
                name="address"
                required
                autoComplete="off"
                maxLength={64}
                defaultValue={wallet?.address}
              />
            </label>
            <small>Проверяется только формат адреса. Переводы не выполняются.</small>
          </>
        )}
        {error && <span role="alert">{error}</span>}
        <button disabled={busy} className="dashboard__primary">
          {busy ? 'Сохраняем…' : 'Сохранить'}
        </button>
      </form>
    </Modal>
  );
}

export default function Settings({ logout }) {
  const [data, setData] = useState(null);
  const [edit, setEdit] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    function refresh() {
      profile()
        .then((result) => {
          if (active) {
            setData(result);
            setError('');
          }
        })
        .catch(() => {
          if (active) setError('Не удалось получить настройки. Обновите страницу.');
        });
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
    };
  }, []);
  if (!data) return <p role="status">{error || 'Загружаем настройки…'}</p>;
  async function save(change) {
    setError('');
    setNotice('');
    setData(await profile(change));
    setNotice(
      change.action === 'password'
        ? 'Пароль изменён. Остальные сеансы завершены.'
        : change.action === 'wallet'
          ? 'Реквизиты сохранены.'
          : 'Сеансы обновлены.',
    );
  }
  async function revoke(id) {
    setBusy(true);
    try {
      await save({ action: 'revoke', id });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <section className="dashboard__panel settings">
        <div className="dashboard__line">
          <h2>Платёжные реквизиты</h2>
          <button className="dashboard__primary" onClick={() => setEdit('wallet')}>
            {data.wallet ? 'Изменить реквизиты' : 'Добавить реквизиты'}
          </button>
        </div>
        {data.wallet ? (
          <div className="dashboard__row">
            <span>USDT · {data.wallet.network}</span>
            <strong>{data.wallet.address}</strong>
          </div>
        ) : (
          <p>Кошелёк USDT пока не добавлен.</p>
        )}
      </section>
      <section className="dashboard__panel settings">
        <div className="dashboard__line">
          <h2>Безопасность</h2>
          <button className="dashboard__primary" onClick={() => setEdit('password')}>
            Сменить пароль
          </button>
        </div>
        <h3>Активные сеансы</h3>
        {data.sessions.map((s) => (
          <div key={s.id} className="dashboard__row">
            <div>
              <strong>{s.device}</strong>
              {s.current && <span className="dashboard__online"> · Текущий</span>}
              <small>Вход {new Date(s.started).toLocaleString('ru-RU')}</small>
            </div>
            <button disabled={busy} onClick={() => (s.current ? logout() : revoke(s.id))}>
              {s.current ? 'Выйти' : 'Завершить'}
            </button>
          </div>
        ))}
        {data.sessions.length > 1 && (
          <button disabled={busy} onClick={() => revoke('others')}>
            Завершить остальные сеансы
          </button>
        )}
      </section>
      {edit && (
        <Edit
          password={edit === 'password'}
          wallet={data.wallet}
          close={() => setEdit(null)}
          save={save}
        />
      )}
    </>
  );
}
