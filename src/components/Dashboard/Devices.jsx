import { useState } from 'react';
import { equipmentFields } from '../../data/dashboard';
import { dateLabel, money, deviceHistory } from './ledger';
import Modal from './Modal';
import './Devices.scss';

function Connection({ onClose, onSubmit }) {
  const [terms, setTerms] = useState(false);
  const [comment, setComment] = useState('');
  return (
    <Modal title="Подключить новое" onClose={onClose}>
      <p>Демозаявка останется только в этой вкладке.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        {equipmentFields.map(({ name, label, options }) => (
          <label key={name}>
            {label}
            <select name={name} required defaultValue="">
              <option disabled value="">
                Выберите
              </option>
              {options.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Комментарий{' '}
          <textarea
            name="comment"
            rows="3"
            maxLength={200}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <small>{comment.length} / 200</small>
        </label>
        <div className="devices__consent">
          <input type="checkbox" required aria-label="Согласен с условиями" />
          <button type="button" onClick={() => setTerms(true)}>
            Согласен с условиями
          </button>
        </div>
        <div className="dashboard__line">
          <button className="dashboard__primary">Отправить заявку</button>
          <button type="button" onClick={onClose}>
            Отменить
          </button>
        </div>
      </form>
      {terms && (
        <Modal title="Условия демоподключения" onClose={() => setTerms(false)}>
          <p>
            Это пробная заявка. Используйте вымышленные данные. Оборудование не подключается,
            начисления и баланс не меняются.
          </p>
          <p>Условия реального подключения и ставку нужно согласовать с менеджером.</p>
          <button className="dashboard__primary" onClick={() => setTerms(false)}>
            Понятно
          </button>
        </Modal>
      )}
    </Modal>
  );
}

function DeviceHistory({ selection, credits, close }) {
  const { id, downtime } = selection;
  const rows = deviceHistory(credits, id, downtime);
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const format = (value) => (downtime ? value + ' ч' : money(value) + ' USDT');
  return (
    <Modal title={(downtime ? 'Простои' : 'Начисления') + ' · ' + id} onClose={close}>
      {!rows.length ? (
        <p>Нет записей за доступный период.</p>
      ) : (
        <>
          <p>
            Демо · {dateLabel(credits[0].day)} — {dateLabel(credits.at(-1).day)}. Всего{' '}
            {format(total)}
          </p>
          <div className="devices__history">
            {rows.map((row) => (
              <div key={row.day} className="dashboard__row">
                <time dateTime={row.day}>{dateLabel(row.day, { dateStyle: 'long' })}</time>
                <strong>{format(row.value)}</strong>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}

export default function Devices({ devices, requests, today, append, credits }) {
  const [history, setHistory] = useState(null);
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  function submit(data) {
    append('requests', { ...data, day: today });
    setSubmitted(true);
    setOpen(false);
  }
  return (
    <section className="dashboard__panel devices">
      <div className="dashboard__line">
        <h2>Мои устройства</h2>
        <button
          className="dashboard__primary"
          onClick={() => {
            setOpen(true);
            setSubmitted(false);
          }}
        >
          Подключить новое
        </button>
      </div>
      <p>
        {devices.filter((device) => device.online).length} из {devices.length} в сети
      </p>
      <div className="devices__grid devices__head">
        <span>Устройство</span>
        <span>Каналы</span>
        <span>Ставка в день</span>
        <span>Подключено</span>
        <span>Статус</span>
      </div>
      {devices.map((d) => (
        <div key={d.id}>
          <div className="devices__grid">
            <div>
              <strong>{d.id}</strong>
              <small>
                {d.type} · {d.maker}
              </small>
            </div>
            <span data-label="Каналы">{d.channels}</span>
            <span data-label="Ставка в день">{d.rate} USDT</span>
            <span data-label="Подключено">{dateLabel(d.connected, { dateStyle: 'short' })}</span>
            <span className={d.online ? 'dashboard__online' : 'devices__offline'}>
              {d.online ? 'В сети' : 'Не в сети'}
            </span>
          </div>
          <div className="devices__actions">
            <button onClick={() => setHistory({ id: d.id, downtime: false })}>Начисления</button>
            <button onClick={() => setHistory({ id: d.id, downtime: true })}>Простои</button>
          </div>
        </div>
      ))}
      {history && (
        <DeviceHistory credits={credits} selection={history} close={() => setHistory(null)} />
      )}
      {submitted && <p role="status">Демозаявка сохранена в этой вкладке.</p>}
      {requests.length > 0 && (
        <div className="devices__requests">
          <h2>Заявки на подключение</h2>
          {requests
            .slice()
            .reverse()
            .map((item, i) => (
              <div key={requests.length - i} className="dashboard__row">
                <strong>
                  {item.type} · {item.maker} · {item.channels} кан.
                </strong>
                <span>{dateLabel(item.day)} · Демо</span>
                {item.comment && <small>{item.comment}</small>}
              </div>
            ))}
        </div>
      )}
      {open && <Connection onClose={() => setOpen(false)} onSubmit={submit} />}
    </section>
  );
}
