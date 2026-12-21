export const sections = [
  { id: 'overview', title: 'Обзор' },
  { id: 'equipment', title: 'Оборудование' },
  { id: 'finance', title: 'Финансы' },
  { id: 'documents', title: 'Документы' },
  { id: 'support', title: 'Поддержка' },
  { id: 'settings', title: 'Настройки' },
];

// Local fixtures only. Amounts are in USDT.
export const demoPartner = {
  id: 'VB-0421',
  name: 'Алексей',
  devices: [
    { id: 'VB-001', channels: 32, online: true },
    { id: 'VB-002', channels: 16, online: true },
    { id: 'VB-003', channels: 32, online: false },
  ],
  earnings: [22, 38, 27, 46, 34, 41, 32, 29, 45, 37, 48, 40, 52, 49].map((amount, index) => ({
    day: index + 1,
    amount,
  })),
};
