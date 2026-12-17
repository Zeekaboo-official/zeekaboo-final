// Public shop API: catalogue, pages, cart prices, placing and viewing orders, tracking, forms.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Client, adminClient, customer, inStockProduct, uid } from '../support/client.mjs';

const c = new Client();
let admin;
let boot;

before(async () => {
  admin = await adminClient();
  // Test shop settings: all three payment choices on, with bank details (so bank transfer can be tested)
  const s = (await admin.get('/api/admin/settings')).data;
  const settings = s.settings || s;
  const r = await admin.put('/api/admin/settings', { ...settings, payments: { cod: true, bank: true, payfast: true }, bankAccounts: 'Test Bank · Zeekaboo · PK00TEST0000000000000000' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  boot = (await c.get('/api/boot')).data;
});

test('health check reports the database', async () => {
  const r = await c.get('/healthz');
  assert.equal(r.status, 200);
  assert.equal(r.data.ok, true);
  assert.equal(r.data.database, 'ok');
});

test('start-up data has settings, categories and payment options', async () => {
  assert.ok(boot.settings.storeName);
  assert.ok(Array.isArray(boot.categories) && boot.categories.length > 0);
  assert.ok(Array.isArray(boot.paymentOptions));
  assert.ok(boot.paymentMethods.includes('cod'));
  assert.ok(boot.paymentMethods.includes('bank'));
  const js = await c.raw('GET', '/api/boot.js');
  assert.equal(js.status, 200);
  assert.match(await js.text(), /^window\.ZK_BOOT=/);
});

test('home data has product rows and promo figures', async () => {
  const r = await c.get('/api/home');
  assert.equal(r.status, 200);
  for (const k of ['featured', 'offers', 'fresh', 'best', 'recent', 'all', 'ages', 'categories', 'promo']) assert.ok(k in r.data, k);
  assert.ok(r.data.allCount > 0);
});

test('product list: paging, sorting, filters and search', async () => {
  const all = (await c.get('/api/products?limit=5&page=1')).data;
  assert.ok(all.total >= all.items.length && all.items.length <= 5);
  const low = (await c.get('/api/products?sort=low&limit=48')).data.items;
  for (let i = 1; i < low.length; i++) assert.ok(low[i - 1].price <= low[i].price, 'sorted by price');
  const cat = boot.categories.find((x) => x.count > 0);
  const inCat = (await c.get(`/api/products?cat=${cat.slug}&limit=48`)).data.items;
  assert.ok(inCat.length > 0);
  assert.ok(inCat.every((p) => p.category && p.category.slug === cat.slug), 'category filter');
  const word = inCat[0].name.split(' ')[0];
  const found = (await c.get(`/api/products?q=${encodeURIComponent(word)}`)).data.items;
  assert.ok(found.some((p) => p.id === inCat[0].id), 'search finds the product');
  const age = (await c.get('/api/products?age=0-2&limit=48')).data.items;
  assert.ok(age.every((p) => p.ages.includes('0-2')), 'age filter');
});

test('product details and related toys; unknown product is 404', async () => {
  const p = (await c.get('/api/products?limit=1')).data.items[0];
  const r = await c.get('/api/products/' + encodeURIComponent(p.slug));
  assert.equal(r.status, 200);
  assert.equal(r.data.product.slug, p.slug);
  assert.ok(Array.isArray(r.data.related));
  assert.equal((await c.get('/api/products/no-such-toy-' + uid())).status, 404);
});

test('information pages', async () => {
  for (const slug of ['about', 'contact', 'shipping', 'returns', 'privacy', 'terms']) {
    const r = await c.get('/api/pages/' + slug);
    assert.equal(r.status, 200, slug);
    assert.ok(r.data.title && r.data.body, slug);
  }
  assert.equal((await c.get('/api/pages/no-such-page')).status, 404);
});

test('cart quote: prices from the server, delivery fee by city, coupons', async () => {
  const p = await inStockProduct(c);
  const q = (await c.post('/api/cart/quote', { items: [{ id: p.id, qty: 1 }], city: 'Karachi' })).data;
  assert.equal(q.subtotal, p.price);
  const fee = boot.settings.delivery;
  const expectFee = fee.freeOver && p.price >= fee.freeOver ? 0 : fee.karachiFee;
  assert.equal(q.deliveryFee, expectFee);
  assert.equal(q.total, q.subtotal - q.discount + q.deliveryFee);
  // coupon made in the admin panel
  const code = 'TEST' + uid().toUpperCase();
  const cr = await admin.post('/api/admin/coupons', { code, type: 'percent', value: 10, min_order: 0, active: true });
  assert.equal(cr.status, 201);
  const q2 = (await c.post('/api/cart/quote', { items: [{ id: p.id, qty: 1 }], city: 'Lahore', coupon: code })).data;
  assert.equal(q2.discount, Math.round(p.price * 0.1));
  const q3 = (await c.post('/api/cart/quote', { items: [{ id: p.id, qty: 1 }], city: 'Karachi', coupon: 'NOPE' + uid() })).data;
  assert.ok(q3.couponError, 'unknown coupon is reported');
  await admin.del(`/api/admin/coupons/${cr.data.id}`);
});

test('cash on delivery order: validation, stock taken, private order page, duplicate submit', async () => {
  const p = await inStockProduct(c);
  const bad = await c.post('/api/orders', { customer: customer({ phone: '12345' }), items: [{ id: p.id, qty: 1 }], payment_option: 'cod' });
  assert.equal(bad.status, 400);
  assert.match(bad.data.error, /mobile/i);
  const key = 'test-' + uid();
  const body = { customer: customer(), items: [{ id: p.id, qty: 1 }], payment_option: 'cod', idempotency_key: key };
  const r = await c.post('/api/orders', body);
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.match(r.data.next, /^\/order\//);
  const again = await c.post('/api/orders', body);
  assert.equal(again.status, 200);
  assert.equal(again.data.number, r.data.number, 'same order returned for a repeated submit');
  const after = (await c.get('/api/products/' + encodeURIComponent(p.slug))).data.product;
  assert.equal(after.stock, p.stock - 1, 'stock taken once');
  const o = await c.get(`/api/orders/${r.data.number}?t=${r.data.token}`);
  assert.equal(o.status, 200);
  assert.equal(o.data.order.payment_method, 'cod');
  assert.equal((await c.get(`/api/orders/${r.data.number}?t=wrong`)).status, 404, 'order needs its private link code');
});

test('too many items is refused with the stock left', async () => {
  const p = await inStockProduct(c);
  const r = await c.post('/api/orders', { customer: customer(), items: [{ id: p.id, qty: p.stock + 5 }], payment_option: 'cod' });
  assert.equal(r.status, 409);
  assert.match(r.data.error, /left|stock/i);
});

test('bank transfer order: details shown, transaction ID and screenshot accepted', async () => {
  const p = await inStockProduct(c);
  const r = await c.post('/api/orders', { customer: customer(), items: [{ id: p.id, qty: 1 }], payment_option: 'bank' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const o = (await c.get(`/api/orders/${r.data.number}?t=${r.data.token}`)).data;
  assert.match(o.bankAccounts, /Test Bank/);
  const empty = await c.post(`/api/orders/${r.data.number}/proof`, { t: r.data.token });
  assert.equal(empty.status, 400);
  const fd = new FormData();
  fd.append('t', r.data.token); fd.append('ref', 'TXN' + uid());
  // a real photo from the project (tiny test images are refused as damaged)
  fd.append('image', new Blob([await readFile(new URL('../../public/assets/videos/blocks.jpg', import.meta.url))], { type: 'image/jpeg' }), 'proof.jpg');
  const ok = await c.post(`/api/orders/${r.data.number}/proof`, fd);
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  const o2 = (await c.get(`/api/orders/${r.data.number}?t=${r.data.token}`)).data.order;
  assert.equal(o2.payment_status, 'awaiting_verification');
});

test('order tracking by order number and mobile number', async () => {
  const p = await inStockProduct(c);
  const cu = customer({ phone: '0321' + String(Math.floor(1000000 + Math.random() * 8999999)) });
  const r = await c.post('/api/orders', { customer: cu, items: [{ id: p.id, qty: 1 }], payment_option: 'cod' });
  const t = await c.get(`/api/track?number=${r.data.number}&phone=${cu.phone}`);
  assert.equal(t.status, 200);
  assert.equal(t.data.token, r.data.token);
  assert.equal((await c.get(`/api/track?number=${r.data.number}&phone=03009999999`)).status, 404);
});

test('newsletter, contact form and review form', async () => {
  const email = `news-${uid()}@example.com`;
  const n1 = await c.post('/api/newsletter', { email });
  assert.equal(n1.status, 201);
  const n2 = await c.post('/api/newsletter', { email });
  assert.equal(n2.data.already, true);
  const ct = await c.post('/api/contact', { name: 'Test Parent', email, phone: '', subject: 'Question', message: 'Do you deliver to Hunza?' });
  assert.equal(ct.status, 201, JSON.stringify(ct.data));
  const bad = await c.post('/api/contact', { name: 'T', email: 'x', subject: '', message: '' });
  assert.equal(bad.status, 400);
  const rv = await c.post('/api/reviews', { name: 'Test Parent', place: 'Karachi', text: 'Lovely toy, arrived quickly.', rating: 5, title: 'Great' });
  assert.equal(rv.status, 201);
  const msgs = (await admin.get('/api/admin/messages')).data;
  assert.ok(JSON.stringify(msgs).includes('Do you deliver to Hunza?'), 'message visible in admin');
});

test('changes without the shop header are refused (CSRF)', async () => {
  const r = await fetch((await import('../support/client.mjs')).BASE + '/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'x@example.com' }) });
  assert.equal(r.status, 403);
});
