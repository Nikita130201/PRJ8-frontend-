export const adminDemo = /^\/admin\/?$/.test(window.location.pathname);
export const dashboardStorage = adminDemo ? 'vider-admin-dashboard-v1' : 'vider-demo-v1';
export const demoNotice = adminDemo
  ? 'Используйте вымышленные данные. Записи хранятся в этой вкладке до её закрытия.'
  : 'Данные сбрасываются при перезапуске локального сервера.';

const key = 'vider-admin-demo-v1';
let simulator;

export async function demoRequest(url, options) {
  if (!adminDemo) return fetch(url, options);
  const { createVendorDemo } = await import('./vendorDemo');
  simulator ??= createVendorDemo({
    snapshot: JSON.parse(sessionStorage.getItem(key)),
    save: (state) => sessionStorage.setItem(key, JSON.stringify(state)),
    matches: (a, b) => a === b,
  });
  return simulator(new Request(new URL(url, window.location.origin), options));
}
