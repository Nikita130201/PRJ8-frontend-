import { demoRequest, adminDemo, dashboardStorage } from '../../demo/request';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import logo from '../../assets/landing/logo.svg';
import './Login.scss';

const endpoint = '/.netlify/functions/session';
const dashboardUrl = '/dashboard/';
const enabled = import.meta.env.DEV || import.meta.env.VITE_DASHBOARD_PREVIEW === 'true';
const externalUrl = import.meta.env.VITE_LOGIN_URL;
const SessionContext = createContext(null);

async function session(method = 'GET', credentials, url = endpoint) {
  const response = await demoRequest(url, {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: credentials ? JSON.stringify(credentials) : undefined,
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Session unavailable');
  return response.json();
}

function LoginForm({ onClose, onSuccess }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const result = await session('POST', {
        login: fields.get('login').trim(),
        password: fields.get('password'),
      });
      if (!result) {
        setError('Неверный логин или пароль.');
        return;
      }
      onSuccess();
    } catch {
      setError('Не удалось войти. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="login" onSubmit={submit}>
      <div className="login__top">
        <img src={logo} alt="Vider.biz" />
        ДЕМО
        <button type="button" aria-label="Закрыть" onClick={onClose}>
          ×
        </button>
      </div>
      <h1>{adminDemo ? 'Демо админки' : 'Вход в кабинет'}</h1>
      <p>
        {adminDemo
          ? 'Только вымышленные данные. Тестовые записи доступны в этой вкладке до её закрытия.'
          : 'Логин и пароль выдаёт менеджер Vider.'}
      </p>
      <label>
        Логин
        <input
          name="login"
          autoComplete="username"
          required
          maxLength={100}
          placeholder="Введите логин"
        />
      </label>
      <label>
        Пароль
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          maxLength={128}
          placeholder="Введите пароль"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="login__submit" disabled={busy}>
        {busy ? 'Вход…' : 'Войти'}
      </button>
    </form>
  );
}

export function Login({ short = false }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const current = useContext(SessionContext);
  useEffect(() => {
    if (current) setOpen(false);
  }, [current]);
  const label = short ? 'Войти' : 'Войти в личный кабинет';
  const className = 'action action--outline';
  if (!enabled || externalUrl)
    return (
      <a className={className} href={externalUrl || '#contacts'}>
        {label}
      </a>
    );
  if (current === undefined)
    return (
      <button className={className} disabled aria-label="Проверяем вход">
        …
      </button>
    );
  if (current)
    return (
      <a className={className} href={dashboardUrl}>
        {short ? 'Профиль' : 'Личный кабинет'}
      </a>
    );

  function enter() {
    setOpen(true);
    dialog.current.showModal();
  }
  return (
    <>
      <button className={className} onClick={enter} aria-haspopup="dialog">
        {label}
      </button>
      {createPortal(
        <dialog
          className="login-dialog"
          aria-label="Вход в кабинет"
          ref={dialog}
          onClose={() => setOpen(false)}
        >
          {open && (
            <LoginForm
              onClose={() => dialog.current.close()}
              onSuccess={() => {
                dialog.current.close();
                window.location.assign(dashboardUrl);
              }}
            />
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}

function useSession(url) {
  const [current, setCurrent] = useState(undefined);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!url) return;
    let latest = 0;
    async function check() {
      const request = ++latest;
      try {
        const data = await session('GET', undefined, url);
        if (request === latest) {
          setCurrent(data);
          setError('');
        }
      } catch {
        if (request === latest) {
          setCurrent(null);
          setError('Не удалось проверить вход. Обновите страницу.');
        }
      }
    }
    function restore(event) {
      if (event.persisted) check();
    }
    check();
    window.addEventListener('pageshow', restore);
    window.addEventListener('focus', check);
    return () => {
      latest++;
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('focus', check);
    };
  }, [url]);
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), current.expires - Date.now());
    return () => clearTimeout(timer);
  }, [current]);
  return { current, error, setError };
}

export function LandingSession({ children }) {
  const { current } = useSession(enabled && !externalUrl ? endpoint + '?status' : null);
  return <SessionContext.Provider value={current}>{children}</SessionContext.Provider>;
}

export function DashboardAccess({ children }) {
  const { current, error, setError } = useSession(endpoint);
  async function logout() {
    try {
      await session('DELETE');
      try {
        sessionStorage.removeItem(dashboardStorage);
      } catch {
        // Storage may be disabled.
      }
      window.location.replace(adminDemo ? '/admin/' : '/');
    } catch {
      setError('Не удалось выйти. Попробуйте ещё раз.');
    }
  }
  if (current === undefined) return <div className="login-page">Проверяем вход…</div>;
  if (!current)
    return (
      <main className="login-page">
        {error && <p role="alert">{error}</p>}
        <LoginForm
          onClose={() => window.location.replace('/')}
          onSuccess={() => window.location.reload()}
        />
      </main>
    );
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {children(current.partner, logout, current.expires, current.admin)}
    </>
  );
}
