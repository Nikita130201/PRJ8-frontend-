// Dev-server only. Never forward a browser-provided URL, headers or query string.
export function vendorReader(session, base, read = fetch) {
  return async (request, address) => {
    const reply = (data, status = 200) =>
      Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
    if (request.method !== 'GET') return reply(null, 405);
    const host = request.headers.get('host')?.split(':')[0];
    if (
      !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address) ||
      !['localhost', '127.0.0.1'].includes(host) ||
      request.headers.get('sec-fetch-site') !== 'same-origin' ||
      request.headers.get('x-vendor-view') !== 'read'
    )
      return reply(null, 403);
    const identity = await session(
      new Request('http://localhost/', {
        headers: { cookie: request.headers.get('cookie') || '' },
      }),
    );
    if (!identity.ok || !(await identity.json())?.admin) return reply(null, 403);
    const { searchParams: params, pathname } = new URL(request.url);
    const page = params.get('page') ?? '1';
    const id = params.get('vendorId');
    const history = pathname === '/history';
    const contacts = pathname === '/contacts';
    const cursor = params.get('cursor');
    const allowed = history
      ? ['vendorId', 'cursor']
      : contacts
        ? ['vendorId']
        : ['page', 'vendorId'];
    if (
      (!history && !contacts && pathname !== '/') ||
      [...params.keys()].some((k) => !allowed.includes(k) || params.getAll(k).length !== 1) ||
      !/^[1-9]\d{0,6}$/.test(page) ||
      ((contacts || history) && !id) ||
      (cursor !== null && (!cursor || cursor.length > 2048)) ||
      (id !== null && (!/^[1-9]\d{0,4}$/.test(id) || Number(id) > 32767))
    )
      return reply(null, 400);
    if (!base) return reply(null, 503);
    const target = new URL(history ? 'vendors/getBalanceHistory' : 'vendors/getVendorsPage', base);
    if (history) {
      target.searchParams.set('id', id);
      target.searchParams.set('limit', '10');
      if (cursor) target.searchParams.set('cursor', cursor);
    } else {
      target.searchParams.set('page', page);
      target.searchParams.set('pageSize', contacts ? '1' : '10');
      if (id) target.searchParams.set('vendorId', id);
    }
    try {
      const response = await read(target, {
        method: 'GET',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      });
      if (response.status === 404 && id && !contacts && !history)
        return reply({ vendors: [], totalCount: 0 });
      if (!response.ok) return reply(null, 502);
      const data = await response.json();
      if (history) {
        if (!Array.isArray(data.entries)) return reply(null, 502);
        return reply({
          entries: data.entries.map(({ id, createdAtUtc, reason, balance, amount }) => ({
            id,
            createdAtUtc,
            reason,
            balance,
            amount,
          })),
          nextCursor: data.nextCursor ?? null,
        });
      }
      if (contacts) {
        const vendor = data.vendors?.find((v) => String(v.vendorId) === id);
        if (!vendor) return reply(null, 404);
        const { phone, email, telegramIds } = vendor;
        return reply({ phone, email, telegramIds });
      }
      const totalCount = Number(data.totalCount);
      if (!Array.isArray(data.vendors) || !Number.isSafeInteger(totalCount) || totalCount < 0)
        return reply(null, 502);
      const vendors = data.vendors.map(
        ({ vendorId, name, surname, balance, totalPaymentRate, equipment }) => ({
          vendorId,
          name: [name, surname].filter(Boolean).join(' '),
          balance,
          totalPaymentRate,
          equipment: (equipment ?? []).map(({ equipmentId, equipmentStatus, paymentRate }) => ({
            equipmentId,
            equipmentStatus,
            paymentRate,
          })),
        }),
      );
      return reply({ vendors, totalCount });
    } catch {
      return reply(null, 502);
    }
  };
}
