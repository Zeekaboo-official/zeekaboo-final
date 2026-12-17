// Customer accounts: sign-up (with the 6-digit email code when email is set up), log in, email-code log in,
// forgotten password, profile, password change, saved addresses, order history, log out.
// Email is caught by the local SMTP stand-in in tests/support/mocks.mjs.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { Client, customer, inStockProduct, mockAvailable, uid, waitForMail } from '../support/client.mjs';

let boot;
let mocks;
const email = `acct-${uid()}@example.com`;
const password = 'first-password-123';
const c = new Client();

const codeFrom = (m) => (m.text.match(/\b(\d{6})\b/) || [])[1];

before(async () => {
  boot = (await new Client().get('/api/boot')).data;
  mocks = await mockAvailable();
});

test('not logged in: /me is empty and private pages are refused', async () => {
  const me = await new Client().get('/api/account/me');
  assert.equal(me.status, 200);
  assert.equal(me.data.customer, null);
  assert.equal((await new Client().get('/api/account/orders')).status, 401);
  assert.equal((await new Client().get('/api/account/addresses')).status, 401);
});

test('sign up (email code when the shop has email set up)', async () => {
  const form = { name: 'Test Parent', email, phone: '03001234567', password };
  if (boot.otp) {
    assert.ok(mocks, 'mock SMTP must be running (node tests/support/mocks.mjs)');
    const direct = await c.post('/api/account/register', form);
    assert.equal(direct.status, 400, 'direct sign-up is refused while email codes are on');
    const s = await c.post('/api/account/register/start', form);
    assert.equal(s.status, 200, JSON.stringify(s.data));
    const mail = await waitForMail(email, /code/i);
    assert.ok(mail, 'code email arrived');
    const wrong = await c.post('/api/account/register/verify', { email, code: '000000' === codeFrom(mail) ? '111111' : '000000' });
    assert.equal(wrong.status, 400);
    const v = await c.post('/api/account/register/verify', { email, code: codeFrom(mail) });
    assert.equal(v.status, 201, JSON.stringify(v.data));
    assert.equal(v.data.customer.email, email);
  } else {
    const r = await c.post('/api/account/register', form);
    assert.equal(r.status, 201, JSON.stringify(r.data));
  }
  const me = await c.get('/api/account/me');
  assert.equal(me.data.customer.email, email);
  const dup = await new Client().post(boot.otp ? '/api/account/register/start' : '/api/account/register', { name: 'Someone', email, password: 'another-pass-123' });
  assert.ok(dup.status >= 400, 'the same email cannot sign up twice');
});

test('log out, wrong password, log in', async () => {
  assert.equal((await c.post('/api/account/logout', {})).status, 200);
  assert.equal((await c.get('/api/account/me')).data.customer, null);
  assert.equal((await c.post('/api/account/login', { email, password: 'wrong-password' })).status, 401);
  const r = await c.post('/api/account/login', { email, password });
  assert.equal(r.status, 200);
  assert.equal(r.data.customer.email, email);
});

test('log in with an emailed code', async (t) => {
  if (!boot.otp) return t.skip('email codes are off on this server (no SMTP_HOST)');
  const k = new Client();
  const s = await k.post('/api/account/login/code', { email });
  assert.equal(s.status, 200);
  const mail = await waitForMail(email, /log in|sign in|code/i);
  const v = await k.post('/api/account/login/code/verify', { email, code: codeFrom(mail) });
  assert.equal(v.status, 200, JSON.stringify(v.data));
  assert.equal((await k.get('/api/account/me')).data.customer.email, email);
});

test('profile and password change', async () => {
  const p = await c.put('/api/account/profile', { name: 'Test Parent Two', phone: '03111234567' });
  assert.equal(p.status, 200);
  assert.equal(p.data.customer.name, 'Test Parent Two');
  assert.equal((await c.put('/api/account/password', { current: 'wrong', next: 'second-password-123' })).status, 400);
  assert.equal((await c.put('/api/account/password', { current: password, next: 'second-password-123' })).status, 200);
  assert.equal((await new Client().post('/api/account/login', { email, password: 'second-password-123' })).status, 200);
});

test('saved addresses: add, edit, make default, delete; checks', async () => {
  const bad = await c.post('/api/account/addresses', { name: 'T', phone: '1', city: 'Nowhere', address: 'x' });
  assert.equal(bad.status, 400);
  const a = await c.post('/api/account/addresses', { label: 'Home', name: 'Test Parent', phone: '03001234567', city: 'Karachi', address: 'House 12, Street 5, Gulshan-e-Iqbal' });
  assert.equal(a.status, 201, JSON.stringify(a.data));
  assert.equal(a.data.items.length, 1);
  assert.equal(a.data.items[0].is_default, true, 'first address is the default');
  const b = await c.post('/api/account/addresses', { label: 'Office', name: 'Test Parent', phone: '03001234567', city: 'Lahore', address: 'Office 3, Main Boulevard, Gulberg', is_default: true });
  assert.equal(b.status, 201);
  assert.equal(b.data.items.find((x) => x.id === b.data.id).is_default, true);
  assert.equal(b.data.items.filter((x) => x.is_default).length, 1);
  const e = await c.put(`/api/account/addresses/${a.data.id}`, { label: 'Home 2', name: 'Test Parent', phone: '03001234567', city: 'Karachi', address: 'House 14, Street 5, Gulshan-e-Iqbal' });
  assert.equal(e.status, 200);
  assert.ok(e.data.items.some((x) => x.label === 'Home 2'));
  const d = await c.del(`/api/account/addresses/${b.data.id}`);
  assert.equal(d.status, 200);
  assert.equal(d.data.items.length, 1);
});

test('orders placed while logged in appear in order history', async () => {
  const p = await inStockProduct(c);
  const o = await c.post('/api/orders', { customer: customer({ email }), items: [{ id: p.id, qty: 1 }], payment_option: 'cod' });
  assert.equal(o.status, 201, JSON.stringify(o.data));
  const list = await c.get('/api/account/orders');
  assert.equal(list.status, 200);
  assert.ok(list.data.items.some((x) => x.number === o.data.number));
});

test('forgotten password: email link resets the password', async (t) => {
  const r = await new Client().post('/api/account/forgot-password', { email });
  assert.equal(r.status, 200);
  const unknown = await new Client().post('/api/account/forgot-password', { email: `nobody-${uid()}@example.com` });
  assert.equal(unknown.status, 200, 'same answer for unknown emails');
  if (!boot.otp) return t.skip('no SMTP on this server: the reset email cannot be checked');
  const mail = await waitForMail(email, /reset/i);
  assert.ok(mail, 'reset email arrived');
  const token = decodeURIComponent((mail.text.match(/reset-password\?token=([^\s"'<&]+)/) || [])[1] || '');
  assert.ok(token, 'link has a token');
  assert.equal((await new Client().post('/api/account/reset-password', { token: 'bad', password: 'third-password-123' })).status, 400);
  const ok = await new Client().post('/api/account/reset-password', { token, password: 'third-password-123' });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.equal((await new Client().post('/api/account/login', { email, password: 'third-password-123' })).status, 200);
  assert.equal((await new Client().post('/api/account/reset-password', { token, password: 'fourth-password-123' })).status, 400, 'link works once');
});
