import { validWallet } from '../data/wallet.js';
import { demoPartner } from '../../server/demoPartner.js';
// Shared simulator for fictional accounts only. No connection to Vendors API.
const hours = 8 * 3600;
const random = (size) =>
  Array.from(crypto.getRandomValues(new Uint8Array(size)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
async function digest(value, salt) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(value), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bytes = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: encoder.encode(salt), hash: 'SHA-256', iterations: 600000 },
    key,
    256,
  );
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
}

async function credentialsFor(password) {
  const salt = random(16);
  return { password, salt, hash: await digest(password, salt) };
}

export function createVendorDemo({ snapshot, save, matches }) {
  const sessions = new Map(snapshot?.sessions);
  const accounts = new Map(snapshot?.accounts);
  let nextId = snapshot?.nextId ?? 422;
  const events = snapshot?.events ?? [];
  let tabToken = snapshot?.token;
  function record(action, vendor) {
    events.push({
      id: events.length + 1,
      at: Date.now(),
      actor: 'admin',
      action,
      vendorId: vendor.id,
      login: vendor.login,
    });
  }

  function issuePassword(vendor, credentials) {
    accounts.set(vendor.login, {
      ...accounts.get(vendor.login),
      vendor,
      hash: credentials.hash,
      salt: credentials.salt,
    });
    return { vendor, password: credentials.password };
  }
  function add(name, login, telegram, note = '', credentials = {}) {
    return issuePassword(
      {
        id: nextId++,
        name,
        login,
        telegram,
        blocked: false,
        archivedAt: null,
        createdAt: Date.now(),
        lastLogin: null,
        note,
      },
      credentials,
    );
  }
  if (!snapshot) {
    add('Анна Орлова', 'vendor001', '100000001');
    add('Илья Соколов', 'vendor002', '100000002');
  }

  const ready = !snapshot
    ? credentialsFor('vendor001').then((credentials) =>
        issuePassword(accounts.get('vendor001').vendor, credentials),
      )
    : null;
  return async (request) => {
    await ready;
    const url = new URL(request.url);
    const headers = new Headers({ 'Cache-Control': 'private, no-store' });
    const reply = (data, status = 200) => {
      if (save && request.method !== 'GET' && status < 300)
        save({ accounts: [...accounts], sessions: [...sessions], events, nextId, token: tabToken });
      return Response.json(data, { headers, status });
    };
    const token = save
      ? tabToken
      : request.headers.get('cookie')?.match(/(?:^|;\s*)vider_local=([\w-]+)/)?.[1];
    const cookie = (value, age) => {
      if (save) {
        tabToken = value;
        return;
      }
      headers.set(
        'Set-Cookie',
        'vider_local=' + value + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age,
      );
    };
    for (const [key, session] of sessions) if (session.expires <= Date.now()) sessions.delete(key);
    const current = sessions.get(token);
    const method = request.method;
    if (!['GET', 'POST', 'DELETE'].includes(method)) return reply(null, 405);
    if (
      request.headers.get('sec-fetch-site') === 'cross-site' ||
      (method !== 'GET' && request.headers.get('content-type') !== 'application/json')
    )
      return reply(null, 403);

    if (url.searchParams.has('profile')) {
      if (!current || current.admin) return reply(null, 403);
      const own = [...accounts.values()].find((a) => 'VB-' + a.vendor.id === current.partner.id);
      if (!own) return reply(null, 403);
      const mine = () =>
        [...sessions.entries()].filter(([, s]) => !s.admin && s.partner.id === current.partner.id);
      const others = () => mine().filter(([key]) => key !== token);
      if (method === 'POST') {
        const data = await request.json().catch(() => null);
        if (data?.action === 'password') {
          if (
            typeof data.old !== 'string' ||
            typeof data.next !== 'string' ||
            data.next.trim().length < 8 ||
            data.next.length > 128 ||
            data.old === data.next
          )
            return reply({ error: 'Выберите другой пароль длиной от 8 до 128 символов.' }, 400);
          const hash = await digest(data.old, own.salt);
          if (!matches(own.hash, hash)) return reply({ error: 'Текущий пароль неверный.' }, 400);
          const credentials = await credentialsFor(data.next);
          if (sessions.get(token) !== current || !matches(own.hash, hash)) return reply(null, 403);
          own.salt = credentials.salt;
          own.hash = credentials.hash;
          for (const [key] of others()) sessions.delete(key);
        } else if (data?.action === 'revoke') {
          for (const [key, s] of others())
            if (data.id === 'others' || s.id === data.id) sessions.delete(key);
        } else if (data?.action === 'wallet') {
          if (data.wallet === null) own.wallet = null;
          else {
            const { network, address } = data.wallet ?? {};
            if (!validWallet(network, address))
              return reply({ error: 'Проверьте сеть и формат адреса.' }, 400);
            own.wallet = { network, address };
          }
        } else return reply(null, 400);
      } else if (method !== 'GET') return reply(null, 405);
      return reply({
        wallet: own.wallet ?? null,
        sessions: mine().map(([key, s]) => ({
          id: s.id,
          current: key === token,
          started: s.started,
          expires: s.expires,
          device: s.device,
        })),
      });
    }

    if (url.searchParams.has('vendors')) {
      if (!current?.admin) return reply(null, 403);
      const id = url.searchParams.get('id');
      if (method === 'GET' && id === null) {
        const view = url.searchParams.get('view');
        if (view === 'audit') return reply([...events].reverse());
        const archived = view === 'archive';
        return reply(
          [...accounts.values()]
            .map((item) => item.vendor)
            .filter((v) => Boolean(v.archivedAt) === archived)
            .sort((a, b) => (archived ? b.archivedAt - a.archivedAt : b.id - a.id)),
        );
      }
      const action = method === 'DELETE' ? 'archive' : url.searchParams.get('action');
      const creating = id === null && method === 'POST' && !action;
      if (
        !creating &&
        (id === null ||
          method === 'GET' ||
          !['edit', 'block', 'unblock', 'reset', 'archive', 'restore'].includes(action))
      )
        return reply(null, 405);
      const data = creating || action === 'edit' ? await request.json().catch(() => null) : null;
      const password = creating || action === 'reset' ? random(12) : null;
      const credentials = password ? await credentialsFor(password) : null;
      const account =
        id === null ? null : [...accounts.values()].find((item) => String(item.vendor.id) === id);
      if (!creating && !account) return reply({ error: 'Вендор не найден. Обновите список.' }, 404);
      if (account && Boolean(account.vendor.archivedAt) !== (action === 'restore'))
        return reply({ error: 'Статус записи изменился. Обновите список.' }, 409);
      if (!creating && action !== 'edit') {
        const { vendor } = account;
        if (['block', 'archive', 'reset'].includes(action)) {
          for (const [key, session] of sessions) {
            if (!session.admin && session.partner.id === 'VB-' + id) sessions.delete(key);
          }
        }
        if (action === 'archive') vendor.archivedAt = Date.now();
        if (action === 'restore') vendor.archivedAt = null;
        if (action === 'block' || action === 'unblock') vendor.blocked = action === 'block';
        const result = action === 'reset' ? issuePassword(vendor, credentials) : { vendor };
        record(action, vendor);
        return reply(result);
      }
      if (![data?.name, data?.login, data?.telegram].every((v) => typeof v === 'string'))
        return reply(null, 400);
      const name = data.name.trim(),
        login = data.login.trim().toLowerCase(),
        telegram = data.telegram.trim();
      if (
        !name ||
        name.length > 80 ||
        !/^[a-z0-9._-]{3,32}$/.test(login) ||
        !/^[1-9]\d{0,17}$/.test(telegram)
      )
        return reply({ error: 'Проверьте имя, логин и числовой Telegram ID.' }, 400);
      const note = data.note ?? '';
      if (typeof note !== 'string' || note.length > 500)
        return reply({ error: 'Комментарий должен быть не длиннее 500 символов.' }, 400);
      if (login === 'admin' || (accounts.has(login) && accounts.get(login) !== account))
        return reply({ error: 'Этот логин уже занят.' }, 409);
      if (
        [...accounts.values()].some((item) => item !== account && item.vendor.telegram === telegram)
      )
        return reply({ error: 'Этот Telegram ID уже используется.' }, 409);
      if (creating) {
        const result = add(name, login, telegram, note.trim(), credentials);
        record('create', result.vendor);
        return reply(result, 201);
      }
      accounts.delete(account.vendor.login);
      Object.assign(account.vendor, { name, login, telegram, note: note.trim() });
      accounts.set(login, account);
      for (const session of sessions.values()) {
        if (!session.admin && session.partner.id === 'VB-' + id) session.partner.name = name;
      }
      record('edit', account.vendor);
      return reply({ vendor: account.vendor });
    }

    if (method === 'GET') {
      const status = url.searchParams.has('status');
      if (!current) return reply(null, status ? 200 : 401);
      return reply(status ? { expires: current.expires } : current);
    }
    if (method === 'DELETE') {
      sessions.delete(token);
      cookie('', 0);
      return reply(null);
    }
    const input = await request.json().catch(() => null);
    if (typeof input?.login !== 'string' || typeof input.password !== 'string')
      return reply(null, 401);
    const login = input.login.toLowerCase();
    const admin = login === 'admin' && input.password === 'admin';
    const account = accounts.get(login);
    const hash = !admin && account?.salt ? await digest(input.password, account.salt) : null;
    if (
      !admin &&
      (!account ||
        account.vendor.archivedAt ||
        account.vendor.blocked ||
        !hash ||
        accounts.get(login) !== account ||
        !account.hash ||
        !matches(account.hash, hash))
    )
      return reply(null, 401);
    if (!admin) account.vendor.lastLogin = Date.now();
    const partner = admin
      ? { name: 'Администратор' }
      : {
          id: 'VB-' + account.vendor.id,
          name: account.vendor.name,
          devices: account.vendor.id === 422 ? demoPartner.devices : [],
        };
    const key = random(32);
    sessions.delete(token);
    const ua = request.headers.get('user-agent') || '';
    const device = save
      ? 'Эта вкладка'
      : /Edg/.test(ua)
        ? 'Edge'
        : /Firefox/.test(ua)
          ? 'Firefox'
          : /Chrome/.test(ua)
            ? 'Chrome'
            : /Safari/.test(ua)
              ? 'Safari'
              : 'Браузер';
    sessions.set(key, {
      admin,
      partner,
      id: random(12),
      started: Date.now(),
      device,
      expires: Date.now() + hours * 1000,
    });
    cookie(key, hours);
    return reply({ ok: true });
  };
}
