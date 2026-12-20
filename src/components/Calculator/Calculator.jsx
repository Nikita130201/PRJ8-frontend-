import { useState } from 'react';
import { models } from '../../data/landing.json';
import './Calculator.scss';

const money = (cents, decimals = 2) =>
  (cents / 100).toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

const conditions = ['Без залога', 'Уточнить залог'];
const dayLabel = (n) => (n === 1 ? '1 день' : n + ' дней');

function Period({ days, setDays }) {
  return (
    <div className="calculator__period">
      <div className="calculator__row">
        03 / СРОК РАБОТЫ
        <div className="calculator__counter">
          <button
            aria-label="Уменьшить срок"
            disabled={days === 1}
            onClick={() => setDays(days - 1)}
          >
            −
          </button>
          <span>
            <b>{days}</b> дн.
          </span>
          <button
            aria-label="Увеличить срок"
            disabled={days === 30}
            onClick={() => setDays(days + 1)}
          >
            +
          </button>
        </div>
      </div>
      <input
        className="calculator__slider"
        aria-label="Срок в днях"
        type="range"
        min="1"
        max="30"
        value={days}
        style={{ '--progress': ((days - 1) / 29) * 100 + '%' }}
        onChange={(e) => setDays(+e.target.value)}
      />
      <div className="calculator__row" aria-hidden="true">
        {[1, 10, 20, 30].map((n) => (
          <span key={n}>{dayLabel(n)}</span>
        ))}
      </div>
      <div className="calculator__presets">
        <span>Быстрый выбор</span>
        {[1, 7, 14, 30].map((n) => (
          <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>
            {dayLabel(n)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Forecast({ model, daily, days }) {
  const total = daily * days;
  return (
    <output className="calculator__forecast" aria-live="polite" aria-atomic="true">
      <span className="calculator__row">
        СВОДКА ДОХОДНОСТИ<span>{model === 0 ? 'СВОЁ' : 'VIDER'}</span>
      </span>
      <span>
        ПРИБЫЛЬ В ДЕНЬ
        <span className="calculator__daily">
          <span>$</span>
          {money(daily)}
          <small>/ день</small>
        </span>
      </span>
      <span className="calculator__total">
        ПРИБЫЛЬ ЗА ВЫБРАННЫЙ СРОК
        <strong>
          <span>$</span>
          {money(total, total % 100 ? 2 : 0)}
        </strong>
        <span>
          Период: <b>{days}</b> дн.
        </span>
      </span>
      <span className="calculator__terms">
        <span>
          Доход в сутки<strong>{models[model].amount.replace(/^Доход /, '')}</strong>
        </span>
        <span>
          УСЛОВИЯ<strong>{conditions[model]}</strong>
        </span>
      </span>
    </output>
  );
}

export default function Calculator({ model, select }) {
  const [channels, setChannels] = useState(32);
  const [days, setDays] = useState(30);
  // The demo frames use 32 channels. Round to cents before multiplying by days.
  const daily = Math.round((models[model].demoCents * channels) / 32);
  return (
    <section className="calculator" id="calculator" aria-labelledby="calculator-title">
      <div className="heading__label">// ИНТЕРАКТИВНАЯ МОДЕЛЬ ДОХОДНОСТИ</div>
      <div className="calculator__panel">
        <div className="calculator__row calculator__brand">
          <span>
            <b>V</b>VIDER
          </span>
          <span>ПРОГНОЗ</span>
        </div>
        <h2 id="calculator-title">Калькулятор прибыли</h2>
        <p>Выберите оборудование, количество каналов и срок работы.</p>
        <div className="calculator__body">
          <div className="calculator__options">
            <div>01 / ФОРМАТ СОТРУДНИЧЕСТВА</div>
            <div className="calculator__models">
              {models.map(({ title, amount }, i) => (
                <button key={title} aria-pressed={model === i} onClick={() => select(i)}>
                  <strong>{title}</strong>
                  <span className="calculator__row">
                    <span>{amount}</span>
                    {conditions[i]}
                  </span>
                </button>
              ))}
            </div>
            <div>02 / КОЛИЧЕСТВО КАНАЛОВ</div>
            <div className="calculator__channels">
              {[8, 16, 32, 64].map((n) => (
                <button key={n} aria-pressed={channels === n} onClick={() => setChannels(n)}>
                  {n} {n < 32 ? 'каналов' : 'канала'}
                </button>
              ))}
            </div>
            <Period days={days} setDays={setDays} />
          </div>
          <Forecast model={model} daily={daily} days={days} />
        </div>
        <small className="calculator__note">
          Демо-расчёт: ставка масштабируется по числу каналов. Залог не вычитается из прогноза.
        </small>
      </div>
    </section>
  );
}
