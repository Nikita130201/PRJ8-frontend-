import { useRef, useState } from 'react';
import data from '../../data/landing.json';
import logo from '../../assets/landing/logo.svg';
import placeholder from '../../assets/landing/placeholder.svg';
import free from '../../assets/landing/free.svg';
import risk from '../../assets/landing/risk.svg';
import money from '../../assets/landing/money.svg';
import power from '../../assets/landing/power.svg';
import wifi from '../../assets/landing/wifi.svg';
import locationIcon from '../../assets/landing/location.svg';
import './Landing.scss';

function Logo() {
  return (
    <a className="brand" href="#top">
      <img src={logo} alt="" />
      <span>
        RU.Vider.<b>Biz</b>
      </span>
    </a>
  );
}
function Login({ short = false }) {
  const url =
    import.meta.env.VITE_DASHBOARD_PREVIEW === 'true'
      ? '/dashboard/'
      : import.meta.env.VITE_LOGIN_URL || (import.meta.env.DEV ? '/dashboard' : null);
  return (
    <a
      className="action action--outline"
      href={url || '#contacts'}
      title={url ? undefined : 'По вопросам входа обратитесь к менеджеру'}
    >
      {short ? 'Войти' : 'Войти в личный кабинет'}
    </a>
  );
}
export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header
      className="masthead"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <div
        className="landing__wrap masthead__inner"
        onClick={(e) => {
          if (e.target.closest('a')) setOpen(false);
        }}
      >
        <Logo />
        <nav id="menu" className={'masthead__menu' + (open ? ' masthead__menu--open' : '')}>
          {data.navigation.map(([id, label]) => (
            <a key={id} href={'#' + id}>
              {label}
            </a>
          ))}
        </nav>
        <div className="actions">
          <Login short />
          <a className="action" href="#apply">
            Стать партнёром
          </a>
        </div>
        <button
          className="masthead__toggle"
          aria-label="Меню"
          aria-controls="menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? '×' : '☰'}
        </button>
      </div>
    </header>
  );
}

export function Hero() {
  return (
    <section className="intro">
      <div>
        <div className="intro__badge">ИНФРАСТРУКТУРА РФ • 32-КАНАЛЬНЫЕ ШЛЮЗЫ</div>
        <h1>
          Доход от <span>$1500/мес</span>
          <br />
          за 32-канальное устройство. РФ.
        </h1>
        <p>{data.intro}</p>
        <div className="actions">
          <a className="action" href="#apply">
            Стать партнёром
          </a>
          <Login />
        </div>
        <div className="intro__stats">
          <div>
            <strong>от $80/день</strong>Доход партнёра
          </div>
          <div>
            <strong>24/7</strong>Постоянная поддержка
          </div>
          <div>
            <strong>USDT</strong>Выплаты по графику
          </div>
        </div>
      </div>
      <div className="intro__media">
        <img className="intro__placeholder" src={placeholder} alt="" />
      </div>
    </section>
  );
}
export function Heading({ name, children }) {
  const { label, title, body } = data.headings[name];
  return (
    <div className="heading">
      <div>
        <div className="heading__label">{label}</div>
        <h2>{title}</h2>
        <p>{body}</p>
      </div>
      {children}
    </div>
  );
}
function Details({ risks = false }) {
  const ref = useRef(null);
  const { label, title, items } = risks ? data.declaration : data.rules;
  const close = () => ref.current.close();
  return (
    <>
      <button className="action action--outline" onClick={() => ref.current.showModal()}>
        {risks ? 'Читать полностью' : 'Подробнее о регламенте'} <span aria-hidden="true">→</span>
      </button>
      <dialog className="details" aria-label={title} ref={ref}>
        <button className="details__close" aria-label="Закрыть" onClick={close}>
          ×
        </button>
        <div className="heading__label">{label}</div>
        <h3>{title}</h3>
        {items.map(([topic, body]) => (
          <p key={topic}>
            <strong>{topic}</strong>
            {risks ? <br /> : ': '}
            {body}
          </p>
        ))}
        <div className="actions">
          <button className="action action--outline" onClick={close}>
            Закрыть
          </button>
          {risks ? (
            <button className="action" onClick={close}>
              Понятно
            </button>
          ) : (
            <a className="action" href="#apply" onClick={close}>
              Перейти к заявке
            </a>
          )}
        </div>
      </dialog>
    </>
  );
}
export function Process() {
  return (
    <section className="process" id="process">
      <Heading name="process">
        <Details />
      </Heading>
      <div className="process__steps">
        {data.steps.map(({ number, title, body, stage, time }) => (
          <article key={number}>
            <b>{number}</b>
            <h3>{title}</h3>
            <p>{body}</p>
            <small>
              {stage} · {time}
            </small>
          </article>
        ))}
      </div>
    </section>
  );
}
export function Models({ select }) {
  return (
    <section className="models" id="models">
      <Heading name="models" />
      <div className="models__grid">
        {data.models.map(({ title, body, tag, benefits, amount, unit }, index) => (
          <article key={title}>
            <small>{tag}</small>
            <h3>{title}</h3>
            <p>{body}</p>
            <div className="models__rate">
              <strong>{amount}</strong> {unit}
            </div>
            <ul>
              {benefits.map((line) => {
                const split = line.indexOf(':') + 1;
                return (
                  <li key={line}>
                    <strong>{line.slice(0, split)}</strong>
                    {line.slice(split)}
                  </li>
                );
              })}
            </ul>
            <a href="#apply" className="action" onClick={() => select(index)}>
              Выбрать «{title}»
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
export function Information() {
  return (
    <>
      <section id="security" className="safety">
        <Heading name="security" />
        <div className="tiles">
          {data.security.map(([title, body], i) => (
            <article key={title}>
              <img src={[free, risk, money][i]} alt="" />
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="risks" className="risks">
        <Heading name="risks">
          <Details risks />
        </Heading>
        <div className="risks__grid">
          {data.risks.map(([title, body], i) => (
            <article key={title}>
              <b>{i + 1}</b>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="infrastructure" className="technical">
        <Heading name="requirements" />
        <div className="tiles">
          {data.requirements.map(([title, value, body], i) => (
            <article key={title}>
              <img src={[power, wifi, locationIcon][i]} alt="" />
              <h3>{title}</h3>
              <strong>{value}</strong>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="faq" className="questions">
        <Heading name="faq" />
        <div className="questions__grid">
          {data.faq.map(([title, body]) => (
            <details key={title}>
              <summary>{title}</summary>
              <p>{body}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
export function Footer() {
  return (
    <footer className="landing__wrap contact" id="contacts">
      <div className="contact__grid">
        <div>
          <Logo />
          <p>{data.footer}</p>
        </div>
        <div>
          <h3>Навигация</h3>
          <a href="#security">Безопасность</a>
          <a href="#calculator">Экономика</a>
          <a href="#infrastructure">Техчасть</a>
        </div>
        <div>
          <h3>Контакты</h3>
          <a href="https://t.me/vider_biz">
            Telegram: <span>@vider_biz</span>
          </a>
          <p>
            Пометка: <span>«Сотрудничество - VB»</span>
          </p>
        </div>
      </div>
      <div className="contact__legal">
        <span>Vider.biz</span> - Проект в процессе регистрации. • Экспертиза в телекоме с 2026 года.
        <small>© 2026 Vider.biz. Все права защищены.</small>
      </div>
    </footer>
  );
}
