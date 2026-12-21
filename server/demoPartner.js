// Fictional devices. The UI derives connection dates from the start of the demo.
export const demoPartner = {
  id: 'VB-0421',
  name: 'Алексей',
  devices: [
    { id: 'VB-001', type: 'Шлюз', maker: 'GoIP', channels: 32, rate: 50, age: 113, online: true },
    { id: 'VB-002', type: 'Шлюз', maker: 'SkyLine', channels: 16, rate: 25, age: 99, online: true },
    {
      id: 'VB-003',
      type: 'Симбанк',
      maker: 'GoIP',
      channels: 32,
      rate: 20,
      age: 72,
      online: false,
    },
    { id: 'VB-004', type: 'Шлюз', maker: 'SkyLine', channels: 64, rate: 80, age: 31, online: true },
    { id: 'VB-005', type: 'Шлюз', maker: 'GoIP', channels: 8, rate: 12, age: 9, online: true },
  ],
};
