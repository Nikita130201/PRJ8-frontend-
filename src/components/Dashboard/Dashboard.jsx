import { lazy, useEffect, useState } from 'react';
import { sections } from '../../data/dashboard';
import logo from '../../assets/landing/logo.svg';
import './Dashboard.scss';
import Devices from './Devices';
import Finance from './Finance';
import Support from './Support';
import { createLedger, shiftDay } from './ledger';
import { useDemo, useToday } from './useDemo';

const Vendors = lazy(() => import('../Vendors/Vendors'));
const adminSections = [
  { id: 'overview', title: 'Сводка' },
  { id: 'vendors', title: 'Вендоры' },
  { id: 'archive', title: 'Архив' },
  { id: 'audit', title: 'Журнал действий' },
];

function currentSection(items, hash) {
  return items.find(({ id }) => id === hash.slice(1).split('/')[0]) ?? items[0];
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

function Content({ section, partner, sessionId }) {
  const { demo, append } = useDemo(sessionId);
  const today = useToday();
  const devices = partner.devices.map((device) => ({
    ...device,
    connected: shiftDay(demo.start, -device.age),
  }));
  const ledger = createLedger(devices, demo.start, today, demo.withdrawals);
  const equipment = (
    <Devices devices={devices} requests={demo.requests} append={append} today={today} />
  );
  const finance = <Finance ledger={ledger} today={today} append={append} />;
  switch (section) {
    case 'overview':
      return (
        <>
          {finance}
          {equipment}
          <Profile partner={partner} />
        </>
      );
    case 'equipment':
      return equipment;
    case 'finance':
      return finance;
    case 'documents':
      return (
        <section className="dashboard__panel">
          <h2>Документов пока нет</h2>
          <p>Здесь появятся договоры и приложения к ним.</p>
        </section>
      );
    case 'support':
      return <Support messages={demo.messages} append={append} />;
    case 'settings':
      return <Profile partner={partner} settings />;
  }
}

export default function Dashboard({ partner, onLogout, sessionId, admin }) {
  const isAdmin = Boolean(admin);
  const items = isAdmin ? adminSections : sections;
  const [hash, setHash] = useState(window.location.hash);
  const section = currentSection(items, hash);
  useEffect(() => {
    function navigate() {
      setHash(window.location.hash);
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
        <nav aria-label={isAdmin ? 'Панель администратора' : 'Кабинет партнёра'}>
          {isAdmin && <strong className="dashboard__role">Администратор</strong>}
          {items.map((item) => (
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
          {isAdmin ? (
            <Vendors key={sessionId + section.id} view={section.id} filter={hash.split('/')[1]} />
          ) : (
            <Content key={sessionId} sessionId={sessionId} section={section.id} partner={partner} />
          )}
        </main>
      </div>
    </div>
  );
}
