import { useState } from 'react';
import { models, packages } from '../../data/landing.json';
import './Calculator.scss';

const money = (cents, decimals = 2) =>
  (cents / 100).toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const dayLabel = (n) => (n === 1 ? '1 день' : n + ' дней');

function Counter({ label, value, onChange, min = 0, max = Infinity, unit }) {
  return (
    <div className="calculator__counter">
      <button
        aria-label={'Уменьшить ' + label}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span>
        <b>{value}</b>
        {unit}
      </span>
      <button
        aria-label={'Увеличить ' + label}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}

function Packages({ counts, setCounts, channels }) {
  return (
    <div>
      <div className="calculator__row">
        02 / ПАКЕТЫ КАНАЛОВ
        <span className="calculator__count">
          Всего каналов: <b>{channels}</b>
        </span>
      </div>
      <div className="calculator__packages">
        {packages.map(({ title, range, size }, i) => (
          <div
            className="calculator__package"
            key={title}
            title={range + ' каналов · в деморасчёте ' + size}
          >
            <strong>{title}</strong>
            <Counter
              label={'число пакетов «' + title + '»'}
              value={counts[i]}
              onChange={(value) =>
                setCounts((prev) => prev.map((count, j) => (i === j ? value : count)))
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function Period({ days, setDays }) {
  return (
    <div className="calculator__period">
      <div className="calculator__row">
        03 / СРОК РАБОТЫ
        <Counter label="срок" value={days} min={1} max={30} unit="дн." onChange={setDays} />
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
      <div className="calculator__row calculator__ticks" aria-hidden="true">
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
      <span className="calculator__income">
        Прибыль в день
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
          Условия<strong>Без залога</strong>
        </span>
      </span>
    </output>
  );
}

export default function Calculator({ model, select }) {
  const [counts, setCounts] = useState(() => packages.map((pack) => pack.initial));
  const [days, setDays] = useState(30);
  const channels = packages.reduce((sum, pack, i) => sum + pack.size * counts[i], 0);
  // Demo rates are quoted for 32 channels. Round once after combining packages.
  const daily = Math.round((models[model].demoCents * channels) / 32);
  return (
    <section className="calculator" id="calculator" aria-labelledby="calculator-title">
      <div className="heading__label">ИНТЕРАКТИВНАЯ МОДЕЛЬ ДОХОДНОСТИ</div>
      <h2 id="calculator-title">Калькулятор прибыли</h2>
      <p>Выберите оборудование, количество каналов и срок работы. Ставки демонстрационные.</p>
      <div className="calculator__body">
        <div className="calculator__options">
          <div>
            01 / ФОРМАТ СОТРУДНИЧЕСТВА
            <div className="calculator__models">
              {models.map(({ title, amount }, i) => (
                <button key={title} aria-pressed={model === i} onClick={() => select(i)}>
                  <strong>{title}</strong>
                  <span className="calculator__row">
                    <span>{amount}</span>Без залога
                  </span>
                </button>
              ))}
            </div>
          </div>
          <Packages counts={counts} setCounts={setCounts} channels={channels} />
          <Period days={days} setDays={setDays} />
        </div>
        <Forecast model={model} daily={daily} days={days} />
      </div>
      <p className="calculator__note">
        * Калькулятор показывает возможный доход. Указанная сумма не гарантирована.
      </p>
    </section>
  );
}
