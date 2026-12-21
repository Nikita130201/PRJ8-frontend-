import { useEffect, useState } from 'react';
import { sections } from '../../data/dashboard';
import logo from '../../assets/landing/logo.svg';
import './Dashboard.scss';

function currentSection() {
  return sections.find(({ id }) => id === window.location.hash.slice(1)) ?? sections[0];
}

function Equipment({ devices }) {
  return (
    <section className="dashboard__panel">
      <h2>Мои устройства</h2>
      {devices.map(({ id, channels, online }) => (
        <div className="dashboard__row" key={id}>
          <strong>{id}</strong>
          <span>
            {channels} {channels === 32 ? 'канала' : 'каналов'}
          </span>
          <span className={online ? 'dashboard__online' : ''}>
            {online ? 'В сети' : 'Не в сети'}
          </span>
        </div>
      ))}
    </section>
  );
}

function Earnings({ entries, showHistory }) {
  const [period, setPeriod] = useState(7);
  const recent = entries.slice(-period);
  const total = recent.reduce((sum, entry) => sum + entry.amount, 0);
  const peak = Math.max(1, ...recent.map((entry) => entry.amount));
  return (
    <section className="dashboard__panel">
      <div className="dashboard__line">
        <h2>Начисления</h2>
        <div className="dashboard__period" role="group" aria-label="Период">
          {[7, 14].map((days) => (
            <button key={days} aria-pressed={period === days} onClick={() => setPeriod(days)}>
              {days} дней
            </button>
          ))}
        </div>
      </div>
      <div className="dashboard__amount" aria-live="polite">
        {total} <span>USDT</span>
      </div>
      <ol className="dashboard__chart" aria-label="Ежедневные начисления за декабрь в USDT">
        {recent.map(({ day, amount }) => (
          <li key={day} aria-label={day + ' декабря, ' + amount + ' USDT'}>
            <span>{amount}</span>
            <div style={{ height: (amount / peak) * 78 + '%' }} />
            <span>{day}</span>
          </li>
        ))}
      </ol>
      <p>Декабрь 2026</p>
      {showHistory && (
        <>
          <h2>История начислений</h2>
          {recent
            .slice()
            .reverse()
            .map(({ day, amount }) => (
              <div className="dashboard__row" key={day}>
                <span>{day} декабря</span>
                <strong>+{amount} USDT</strong>
              </div>
            ))}
        </>
      )}
    </section>
  );
}

function Profile({ partner, settings = false }) {
  return (
    <section className="dashboard__panel">
      <h2>Профиль партнёра</h2>
      <div className="dashboard__row">
        <span>Имя</span>
        <strong>{partner.name}</strong>
      </div>
      <div className="dashboard__row">
        <span>Номер партнёра</span>
        <strong>{partner.id}</strong>
      </div>
      {settings ? (
        <p>Редактирование недоступно в демоверсии.</p>
      ) : (
        <a href="#settings">Настройки профиля →</a>
      )}
    </section>
  );
}

function Content({ section, partner }) {
  const { devices, earnings } = partner;
  switch (section) {
    case 'overview':
      return (
        <>
          <Earnings entries={earnings} />
          <div className="dashboard__columns">
            <Equipment devices={devices} />
            <Profile partner={partner} />
          </div>
        </>
      );
    case 'equipment':
      return <Equipment devices={devices} />;
    case 'finance':
      return <Earnings entries={earnings} showHistory />;
    case 'documents':
      return (
        <section className="dashboard__panel">
          <h2>Документов пока нет</h2>
          <p>Здесь появятся договоры и приложения к ним.</p>
        </section>
      );
    case 'support':
      return (
        <section className="dashboard__panel">
          <h2>Связаться с менеджером</h2>
          <p>Укажите номер партнёра при обращении. Отправка сообщений из демоверсии отключена.</p>
        </section>
      );
    case 'settings':
      return <Profile partner={partner} settings />;
  }
}

export default function Dashboard({ partner, onLogout }) {
  const [section, setSection] = useState(currentSection);
  useEffect(() => {
    function navigate() {
      setSection(currentSection());
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  useEffect(() => {
    document.title = section.title + ' · Кабинет Vider.biz';
  }, [section]);
  return (
    <div className="dashboard">
      <header className="dashboard__line">
        <a className="dashboard__brand" href="/">
          <img src={logo} alt="" />
          RU.Vider.Biz
        </a>
        <div className="dashboard__line">
          <a href="/">На сайт ↗</a>
          <button type="button" onClick={onLogout}>
            Выйти
          </button>
        </div>
      </header>
      <div className="dashboard__layout">
        <nav aria-label="Кабинет партнёра">
          {sections.map((item) => (
            <a
              key={item.id}
              aria-current={section.id === item.id ? 'page' : undefined}
              href={'#' + item.id}
            >
              {item.title}
            </a>
          ))}
        </nav>
        <main>
          <div className="dashboard__line">
            <h1>{section.title}</h1>
            <span className="dashboard__demo">Демо · Тестовые данные</span>
          </div>
          <Content section={section.id} partner={partner} />
        </main>
      </div>
    </div>
  );
}
