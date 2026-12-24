// All hosted demo routes share one tab-scoped simulator. Only Vite uses the local server.
export const tabDemo = !import.meta.env.DEV;
export const dashboardStorage = tabDemo ? 'vider-admin-dashboard-v1' : 'vider-demo-v1';
export const demoNotice = tabDemo
  ? 'Используйте вымышленные данные. Записи хранятся в этой вкладке до её закрытия.'
  : 'Данные сбрасываются при перезапуске локального сервера.';

const key = 'vider-admin-demo-v2';
let simulator;

export async function demoRequest(url, options) {
  if (!tabDemo) return fetch(url, options);
  if (!simulator && url.endsWith('?status') && !sessionStorage.getItem(key))
    return Response.json(null);
  const { createVendorDemo } = await import('./vendorDemo');
  simulator ??= createVendorDemo({
    snapshot: JSON.parse(sessionStorage.getItem(key)),
    save: (state) => sessionStorage.setItem(key, JSON.stringify(state)),
    matches: (a, b) => a === b,
  });
  return simulator(new Request(new URL(url, window.location.origin), options));
}

export async function profile(action) {
  const response = await demoRequest('/.netlify/functions/session?profile', {
    method: action ? 'POST' : 'GET',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: action ? JSON.stringify(action) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error || 'Обновите страницу и войдите снова.');
  return data;
}
