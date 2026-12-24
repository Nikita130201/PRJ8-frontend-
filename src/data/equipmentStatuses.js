const company = 'Собственное оборудование компании';
const leased = 'Оборудование вендора · субаренда';
const sim = 'SIM-банк';
const external = 'Стороннее оборудование · вендор от компании';

const available = 'Доступно для Rent. Работает без клиента.';
const sharedOpen = 'Каналы разделены между клиентами. Новые подключения доступны.';
const sharedFull = 'Каналы разделены между клиентами. Новые подключения недоступны.';

const owners = new Map([
  [company, 'Компания'],
  [leased, 'Субаренда'],
  [sim, 'SIM-банк'],
  [external, 'Стороннее'],
]);

const working = ['В работе', 'working'];
const open = ['Есть каналы', 'working', sharedOpen];
const full = ['Каналы заняты', 'working', sharedFull];
const rent = ['Для аренды', 'available', available];

const statuses = new Map([
  [
    'l',
    [
      company,
      'Остановлено',
      'stopped',
      'Работа остановлена. Оборудования нет в наличии, возобновление работы не ожидается.',
    ],
  ],
  ['lo', [company, 'Утрачено', 'error', 'Оборудование утрачено. Списывается в убытки.']],
  ['nd', [company, 'Неисправно', 'error']],
  ['g', [company, 'Склад / ремонт', 'pending', 'На складе или в ремонте']],
  ['p', [company, 'На паузе', 'pending', 'Пауза. Оборудование на руках и готово к работе.']],
  ['w', [company, ...working]],
  ['sm', [company, 'Смена номера', 'pending', 'Оборудование сменило номер.']],
  ['d', [company, 'В пути', 'pending', 'В пути на локацию']],
  ['rp', [company, ...rent]],
  ['wcd', [company, ...open]],
  ['wcn', [company, ...full]],
  ['nr', [leased, 'Недоступно', 'error', 'Нет в наличии или продолжение работы маловероятно.']],
  [
    'sr',
    [leased, 'Под вопросом', 'pending', 'Предположительно в наличии. Продолжение работы возможно.'],
  ],
  ['wr', [leased, ...working]],
  ['br', [leased, ...rent]],
  ['wrcd', [leased, ...open]],
  ['wrcn', [leased, ...full]],
  ['ws', [sim, ...working]],
  ['ps', [sim, 'На паузе', 'pending', 'На паузе. Доступен для подключения.']],
  ['pr', [sim, 'На тестах', 'pending', 'На тестах. Доступен для подключения.']],
  ['rr', [external, ...working]],
  ['mr', [external, 'На паузе', 'pending']],
  ['rs', [external, ...rent]],
]);

export function equipmentStatus(value) {
  const code = String(value ?? '').trim();
  const [group, label, state, description = label] = statuses.get(code.toLowerCase()) ?? [
    null,
    code ? 'Неизвестный статус' : 'Статус не указан',
    'unknown',
  ];
  return {
    code,
    owner: owners.get(group) ?? '—',
    label,
    state,
    detail: [group, description].filter(Boolean).join(' · '),
  };
}
