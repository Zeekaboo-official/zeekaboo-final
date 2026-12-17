// Admin panel API: log in, catalogue, stock, orders, reviews, coupons, lists, owner-only settings and staff accounts.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { Client, ADMIN, adminClient, customer, uid } from '../support/client.mjs';

let a;
before(async () => { a = await adminClient(); });

test('log in is required; wrong password is refused', async () => {
  assert.equal((await new Client({ admin: true }).get('/api/admin/products')).status, 401);
  assert.equal((await new Client({ admin: true }).post('/api/admin/login', { email: ADMIN.email, password: 'wrong-password-1' })).status, 401);
  const me = await a.get('/api/admin/me');
  assert.equal(me.status, 200);
  assert.equal((await a.get('/api/admin/dashboard')).status, 200);
});

test('a customer session cannot use the admin API', async () => {
  const c = new Client();
  await c.get('/api/boot');
  assert.equal((await c.get('/api/admin/products')).status, 401);
});

test('categories and products: create, edit, stock adjust, show in shop, delete', async () => {
  const slug = 'test-cat-' + uid();
  const cat = await a.post('/api/admin/categories', { name: 'Test Cat', slug, description: 'x', position: 99, active: true });
  assert.equal(cat.status, 201, JSON.stringify(cat.data));
  assert.ok((await a.post('/api/admin/categories', { name: 'Dup', slug, active: true })).status >= 400, 'duplicate address refused');
  assert.equal((await a.put(`/api/admin/categories/${cat.data.id}`, { name: 'Test Cat 2', slug, description: 'y', position: 98, active: true })).status, 200);
  const sku = 'TST-' + uid().toUpperCase();
  const p = await a.post('/api/admin/products', { name: 'Test Toy ' + sku, description: 'A test toy', category_id: cat.data.id, ages: ['3-5'], price: 999, stock: 5, sku, active: true, featured: false });
  assert.equal(p.status, 201, JSON.stringify(p.data));
  const id = p.data.id;
  assert.equal((await a.get(`/api/admin/products/${id}`)).status, 200);
  assert.equal((await a.put(`/api/admin/products/${id}`, { name: 'Test Toy ' + sku, description: 'Edited', category_id: cat.data.id, ages: ['3-5'], price: 1100, stock: 5, sku, active: true, featured: true })).status, 200);
  assert.ok((await a.post(`/api/admin/inventory/${id}/adjust`, { change: 2, reason: 'restock', note: 'test' })).status < 300);
  const shop = (await new Client().get(`/api/products?cat=${slug}`)).data.items;
  assert.equal(shop.length, 1);
  assert.equal(shop[0].price, 1100);
  assert.equal(shop[0].stock, 7);
  const moves = await a.get('/api/admin/inventory/movements');
  assert.equal(moves.status, 200);
  assert.ok((await a.del(`/api/admin/products/${id}`)).status < 300);
  assert.equal((await new Client().get(`/api/products?cat=${slug}`)).data.items.length, 0);
  assert.ok((await a.del(`/api/admin/categories/${cat.data.id}`)).status < 300);
});

test('orders: list, search, status changes, cancel returns stock, CSV', async () => {
  const shop = new Client();
  const prod = (await shop.get('/api/products?limit=48&stock=in')).data.items.find((x) => x.stock >= 2);
  const o = await shop.post('/api/orders', { customer: customer(), items: [{ id: prod.id, qty: 2 }], payment_option: 'cod' });
  assert.equal(o.status, 201);
  const list = await a.get(`/api/admin/orders?q=${o.data.number}`);
  assert.equal(list.status, 200);
  const row = list.data.items.find((x) => x.number === o.data.number);
  assert.ok(row, 'order found by search');
  assert.equal((await a.get(`/api/admin/orders/${row.id}`)).status, 200);
  assert.equal((await a.put(`/api/admin/orders/${row.id}`, { status: 'confirmed', note: 'called the customer' })).status, 200);
  const pub = (await shop.get(`/api/orders/${o.data.number}?t=${o.data.token}`)).data.order;
  assert.equal(pub.status, 'confirmed', 'customer sees the new status');
  const before = (await shop.get('/api/products/' + prod.slug)).data.product.stock;
  assert.equal((await a.put(`/api/admin/orders/${row.id}`, { status: 'cancelled' })).status, 200);
  const after = (await shop.get('/api/products/' + prod.slug)).data.product.stock;
  assert.equal(after, before + 2, 'cancel puts the stock back');
  assert.equal((await a.put(`/api/admin/orders/${row.id}`, { status: 'cancelled' })).status, 200);
  assert.equal((await shop.get('/api/products/' + prod.slug)).data.product.stock, after, 'stock returned only once');
  const csv = await a.raw('GET', '/api/admin/orders.csv');
  assert.equal(csv.status, 200);
  assert.match(await csv.text(), new RegExp(o.data.number));
});

test('reviews: customer feedback stays hidden until published', async () => {
  const text = 'Test review ' + uid();
  assert.equal((await new Client().post('/api/reviews', { name: 'Test Parent', place: 'Karachi', text, rating: 5, title: 'Lovely' })).status, 201);
  const all = (await a.get('/api/admin/reviews')).data.items;
  const r = all.find((x) => x.text === text);
  assert.ok(r, 'review in admin');
  assert.equal(r.published, false);
  const visible = async () => JSON.stringify((await new Client().get('/api/boot')).data.reviews || []).includes(text);
  assert.equal(await visible(), false);
  assert.equal((await a.put(`/api/admin/reviews/${r.id}`, { ...r, published: true })).status, 200);
  assert.equal(await visible(), true, 'published review is on the shop');
  assert.equal((await a.del(`/api/admin/reviews/${r.id}`)).status, 200);
  assert.equal(await visible(), false);
});

test('coupons, pages and customer lists', async () => {
  const co = await a.post('/api/admin/coupons', { code: 'T' + uid().toUpperCase(), type: 'percent', value: 10, active: true });
  assert.equal(co.status, 201);
  assert.ok((await a.post('/api/admin/coupons', { code: 'BAD', type: 'percent', value: 95 })).status === 400, 'over 90% refused');
  assert.ok((await a.del(`/api/admin/coupons/${co.data.id}`)).status < 300);
  for (const p of ['/coupons', '/pages', '/customers', '/messages', '/subscribers', '/inventory']) assert.equal((await a.get('/api/admin' + p)).status, 200, p);
  assert.equal((await a.raw('GET', '/api/admin/subscribers.csv')).status, 200);
  const slug = 'test-page-' + uid();
  assert.ok((await a.put(`/api/admin/pages/${slug}`, { title: 'Test page', body: 'Hello' })).status < 300);
  assert.equal((await new Client().get('/api/pages/' + slug)).data.title, 'Test page');
  assert.ok((await a.del(`/api/admin/pages/${slug}`)).status < 300);
});

test('owner-only areas: staff can manage orders but not settings or admins', async () => {
  assert.equal((await a.get('/api/admin/settings')).status, 200);
  assert.equal((await a.get('/api/admin/users')).status, 200);
  const email = `staff-${uid()}@example.com`;
  const u = await a.post('/api/admin/users', { email, name: 'Test Staff', password: 'staff-password-123', role: 'staff' });
  assert.equal(u.status, 201, JSON.stringify(u.data));
  const s = new Client({ admin: true });
  assert.equal((await s.post('/api/admin/login', { email, password: 'staff-password-123' })).status, 200);
  assert.equal((await s.get('/api/admin/orders')).status, 200);
  assert.equal((await s.get('/api/admin/settings')).status, 403);
  assert.equal((await s.get('/api/admin/users')).status, 403);
  assert.equal((await a.patch(`/api/admin/users/${u.data.id}`, { active: false })).status, 200);
});

test('settings: a partial save keeps everything else', async () => {
  const before = (await a.get('/api/admin/settings')).data.settings;
  const tagline = 'Test tagline ' + uid();
  assert.equal((await a.put('/api/admin/settings', { tagline })).status, 200);
  const after = (await a.get('/api/admin/settings')).data.settings;
  assert.equal(after.tagline, tagline);
  assert.deepEqual(after.cities, before.cities);
  assert.deepEqual(after.delivery, before.delivery);
  assert.equal((await new Client().get('/api/boot')).data.settings.tagline, tagline, 'shop sees the change at once');
  await a.put('/api/admin/settings', { tagline: before.tagline });
});
