import React from 'react';
import ReactDOM from 'react-dom/client';
import { DashboardAccess, LandingSession } from './components/Login/Login';
import App from './App.jsx';
import './styles/global.scss';

const Dashboard =
  (import.meta.env.DEV || import.meta.env.VITE_DASHBOARD_PREVIEW === 'true') &&
  /^\/(dashboard|admin)\/?$/.test(window.location.pathname)
    ? React.lazy(() => import('./components/Dashboard/Dashboard'))
    : null;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {Dashboard ? (
      <React.Suspense fallback="Загрузка кабинета…">
        <DashboardAccess>
          {(partner, onLogout, sessionId, admin) => (
            <Dashboard admin={admin} sessionId={sessionId} partner={partner} onLogout={onLogout} />
          )}
        </DashboardAccess>
      </React.Suspense>
    ) : (
      <LandingSession>
        <App />
      </LandingSession>
    )}
  </React.StrictMode>,
);
