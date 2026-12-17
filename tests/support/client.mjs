// Small HTTP client for the API tests: keeps the session cookie, sends the CSRF header the shop requires,
// and refuses to run against anything but this computer (the tests create orders, customers and settings).
import crypto from 'node:crypto';

export const BASE = (process.env.TEST_BASE_URL || 'http://127.0.0.1:8787').replace(/\/$/, '');
export const MOCK_API = (process.env.TEST_MOCK_API || 'http://127.0.0.1:4011').replace(/\/$/, '');
export const ADMIN = {
  email: process.env.TEST_ADMIN_EMAIL || 'audit-test@example.com',
  password: process.env.TEST_ADMIN_PASSWORD || 'audit-test-password-123',
};
// The PayFast test key must match PAYFAST_SECURED_KEY / PAYFAST_MERCHANT_ID given to the test server (tests/README.md)
export const PAYFAST = { merchantId: process.env.TEST_PAYFAST_MERCHANT_ID || 'TEST-MERCHANT', securedKey: process.env.TEST_PAYFAST_SECURED_KEY || 'test-secured-key' };

const host = new URL(BASE).hostname;
if (!['127.0.0.1', 'localhost', '::1'].includes(host) && process.env.TEST_ALLOW_REMOTE !== '1') {
  throw new Error(`Refusing to run the test suite against ${BASE}: it writes orders, customers and settings. Use a local test server.`);
}

export class Client {
  // Each client is a separate visitor with its own address, so the per-visitor rate limits (e.g. 10 log-ins per 15 minutes)
  // apply per test, as they do per customer on the live site. tests/api/limits.test.mjs checks the limits themselves.
  constructor({ admin = false, ip } = {}) {
    this.cookie = ''; this.admin = admin;
    this.ip = ip || `10.${crypto.randomInt(0, 255)}.${crypto.randomInt(0, 255)}.${crypto.randomInt(1, 254)}`;
  }
  async raw(method, path, { body, headers = {}, redirect = 'manual' } = {}) {
    const h = { 'X-Requested-With': this.admin ? 'zeekaboo-admin' : 'zeekaboo', Accept: 'application/json', 'CF-Connecting-IP': this.ip, ...headers };
    if (this.cookie) h.Cookie = this.cookie;
    let payload = body;
    if (body !== undefined && !(body instanceof FormData) && !(body instanceof URLSearchParams)) { h['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(BASE + path, { method, headers: h, body: payload, redirect });
    const sc = res.headers.get('set-cookie');
    if (sc && /zk_sid=/.test(sc)) this.cookie = sc.split(';')[0];
    return res;
  }
  async req(method, path, opts) {
    const res = await this.raw(method, path, opts);
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data, headers: res.headers };
  }
  get(p, o) { return this.req('GET', p, o); }
  post(p, body, o = {}) { return this.req('POST', p, { ...o, body }); }
  put(p, body, o = {}) { return this.req('PUT', p, { ...o, body }); }
  patch(p, body, o = {}) { return this.req('PATCH', p, { ...o, body }); }
  del(p, o) { return this.req('DELETE', p, o); }
}

export async function adminClient() {
  const c = new Client({ admin: true });
  const r = await c.post('/api/admin/login', ADMIN);
  if (r.status !== 200) throw new Error(`Admin login failed (${r.status}): ${JSON.stringify(r.data)}`);
  return c;
}

// Emails captured by tests/support/mocks.mjs
export async function mailsTo(address) {
  const r = await fetch(`${MOCK_API}/mail?to=${encodeURIComponent(address.toLowerCase())}`);
  return r.json();
}
export async function waitForMail(address, match, { timeout = 8000 } = {}) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const list = await mailsTo(address).catch(() => []);
    const m = list.filter((x) => !match || match.test(x.subject + '\n' + x.text)).pop();
    if (m) return m;
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
}
export async function mockAvailable() {
  try { const r = await fetch(`${MOCK_API}/mail`); return r.ok; } catch { return false; }
}

export const uid = () => crypto.randomBytes(4).toString('hex');
export const payfastHash = (basketId, errCode) => crypto.createHash('sha256').update(`${basketId}|${PAYFAST.securedKey}|${PAYFAST.merchantId}|${errCode}`).digest('hex');

// A checkout customer that passes the server's checks
export function customer(extra = {}) {
  return { first_name: 'Test', last_name: 'Parent', email: `parent-${uid()}@example.com`, phone: '03001234567', province: 'Sindh', city: 'Karachi', area: 'Gulshan-e-Iqbal Block 13', street: 'Street 5, near KDA Market', house: 'House 12', postal_code: '75300', notes: '', ...extra };
}

// First in-stock product with at least `min` units (from the public API)
export async function inStockProduct(c, min = 2) {
  const r = await c.get('/api/products?limit=48&stock=in');
  const p = r.data.items.find((x) => x.stock >= min);
  if (!p) throw new Error('No product with enough stock in the test database');
  return p;
}
