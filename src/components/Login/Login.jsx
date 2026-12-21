import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import logo from '../../assets/landing/logo.svg';
import './Login.scss';

const endpoint = '/.netlify/functions/session';
const dashboardUrl = '/dashboard/';

async function session(method = 'GET', credentials) {
  const response = await fetch(endpoint, {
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
      <h1>Вход в кабинет</h1>
      <p>Логин и пароль выдаёт менеджер Vider.</p>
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
  const enabled = import.meta.env.DEV || import.meta.env.VITE_DASHBOARD_PREVIEW === 'true';
  const externalUrl = import.meta.env.VITE_LOGIN_URL;
  const label = short ? 'Войти' : 'Войти в личный кабинет';
  const className = 'action action--outline';
  if (!enabled || externalUrl)
    return (
      <a className={className} href={externalUrl || '#contacts'}>
        {label}
      </a>
    );
  async function enter() {
    const current = await session().catch(() => null);
    if (current) {
      window.location.assign(dashboardUrl);
      return;
    }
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
              onSuccess={() => window.location.assign(dashboardUrl)}
            />
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}

export function DashboardAccess({ children }) {
  const [current, setCurrent] = useState(undefined);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const data = await session();
        if (active) {
          setCurrent(data);
          setError('');
        }
      } catch {
        if (active) {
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
      active = false;
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('focus', check);
    };
  }, []);
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), current.expires - Date.now());
    return () => clearTimeout(timer);
  }, [current]);
  async function logout() {
    try {
      await session('DELETE');
      window.location.replace('/');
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
      {children(current.partner, logout)}
    </>
  );
}
