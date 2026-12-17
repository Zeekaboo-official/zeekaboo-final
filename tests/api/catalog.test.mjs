// Version 6 catalogue features: brands (admin + shop), subcategories and filter counts, search suggestions, product
// details (features, specifications, SKU), product reviews (shown only after the shop publishes them, with real star
// ratings), "frequently bought together" (from real orders only), wish lists (browser for visitors, account for
// customers), the delete safeguard for toys in orders, and the starter catalogue import (safe to run twice).
// Needs database/migrations/009_catalog_v6.sql (npm run migrate) on the test database.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Client, adminClient, customer, mockAvailable, uid, waitForMail } from '../support/client.mjs';

const run = promisify(execFile);
let a; let shop; let boot;
const tag = uid();
const state = {};

before(async () => {
  a = await adminClient();
  shop = new Client();
  boot = (await shop.get('/api/boot')).data;
});

test('the shop knows the version 6 fields are available', async () => {
  assert.equal(boot.wishlistSync, true, 'run npm run migrate (migration 009) on the test database');
  assert.ok(Array.isArray(boot.brands));
  assert.ok(boot.categories.every((c) => Array.isArray(c.subs)));
});

test('admin: brands – add, duplicate refused, edit; product with brand, type, features and specifications', async () => {
  const slug = 'test-brand-' + tag;
  const b = await a.post('/api/admin/brands', { name: 'Test Brand ' + tag, slug, description: 'Toys for tests', featured: true });
  assert.equal(b.status, 201, JSON.stringify(b.data));
  assert.ok((await a.post('/api/admin/brands', { name: 'Again', slug })).status >= 400, 'duplicate link name refused');
  assert.equal((await a.put(`/api/admin/brands/${b.data.id}`, { name: 'Test Brand ' + tag, slug, description: 'Toys made for testing', featured: true, active: true })).status, 200);
  state.brand = { id: b.data.id, slug };

  const cats = (await a.get('/api/admin/categories')).data.items;
  const cat = cats.find((c) => c.active) || cats[0];
  const sku = 'V6-' + tag.toUpperCase();
  const body = {
    name: 'Test Brand Robot ' + tag, description: 'A robot for the version 6 tests.', category_id: cat.id, ages: ['6-8'], price: 2500, stock: 9, sku, active: true,
    brand_id: b.data.id, subcategory: 'Test robots ' + tag, features: 'Walks\nTalks\n\nLights up', specs: 'Material: Plastic\nBatteries: 3 x AA\nnot a spec line',
    tags: 'automaton, droid', seo_title: 'Test robot title ' + tag, seo_description: 'Test robot description',
  };
  const p = await a.post('/api/admin/products', body);
  assert.equal(p.status, 201, JSON.stringify(p.data));
  state.product = { id: p.data.id, slug: p.data.slug, sku, cat: cat.slug, sub: 'test-robots-' + tag };
  const got = (await a.get(`/api/admin/products/${p.data.id}`)).data;
  assert.equal(got.brand_id, b.data.id);
  assert.equal(got.subcategory.name, 'Test robots ' + tag);
  assert.deepEqual(got.features, ['Walks', 'Talks', 'Lights up']);
  assert.deepEqual(got.specs, [['Material', 'Plastic'], ['Batteries', '3 x AA']]);
  assert.ok((await a.post('/api/admin/products', { ...body, sku: sku + 'X', brand_id: 999999 })).status >= 400, 'unknown brand refused');
});

test('shop: product page data, brand page, brand and type filters with counts', async () => {
  const { slug, sub, cat } = state.product;
  const d = (await shop.get('/api/products/' + slug)).data;
  assert.equal(d.product.brand.slug, state.brand.slug);
  assert.equal(d.product.sku, state.product.sku);
  assert.equal(d.product.subcategory.slug, sub);
  assert.deepEqual(d.product.features, ['Walks', 'Talks', 'Lights up']);
  assert.ok(Array.isArray(d.related) && Array.isArray(d.together) && d.reviews && Array.isArray(d.reviews.items));

  const brand = await shop.get('/api/brands/' + state.brand.slug);
  assert.equal(brand.status, 200);
  assert.equal(brand.data.count, 1);
  assert.equal((await shop.get('/api/brands/no-such-brand-' + tag)).status, 404);
  assert.ok((await shop.get('/api/brands')).data.items.some((x) => x.slug === state.brand.slug));

  const byBrand = (await shop.get(`/api/products?brand=${state.brand.slug}&facets=1`)).data;
  assert.equal(byBrand.total, 1);
  assert.equal(byBrand.items[0].slug, slug);
  const bySub = (await shop.get(`/api/products?cat=${cat}&sub=${sub}&facets=1`)).data;
  assert.equal(bySub.total, 1);
  assert.ok(bySub.facets.subcategories.some((x) => x.slug === sub && x.count === 1), 'type list with its number of toys');
  // the brand list ignores the chosen brand, so more than one brand can be ticked
  assert.ok(byBrand.facets.brands.some((x) => x.slug === state.brand.slug && x.count === 1));

  // search also finds a toy by its search words and brand
  assert.ok((await shop.get('/api/products?q=droid')).data.items.some((x) => x.slug === slug), 'search words (tags)');
  assert.ok((await shop.get('/api/products?q=' + encodeURIComponent('Test Brand ' + tag))).data.items.some((x) => x.slug === slug), 'brand name');

  const seo = (await shop.get('/api/seo?path=' + encodeURIComponent('/product/' + slug))).data;
  assert.equal(seo.title, 'Test robot title ' + tag);
  const prod = seo.data.find((x) => x['@type'] === 'Product');
  assert.equal(prod.brand.name, 'Test Brand ' + tag);
  assert.equal(prod.sku, state.product.sku);
  assert.ok(!prod.aggregateRating, 'no rating without published reviews');
  const brandSeo = (await shop.get('/api/seo?path=' + encodeURIComponent('/brand/' + state.brand.slug))).data;
  assert.equal(brandSeo.title, `Test Brand ${tag} toys | ${boot.settings.storeName}`);
  const sitemap = await (await fetch(new URL('/sitemap.xml', (await import('../support/client.mjs')).BASE))).text();
  assert.ok(sitemap.includes('/brand/' + state.brand.slug), 'brand page in the sitemap');
});

test('search suggestions: toys, categories and the total', async () => {
  const s = (await shop.get('/api/search/suggest?q=' + encodeURIComponent('Robot ' + tag))).data;
  assert.ok(s.products.some((p) => p.slug === state.product.slug));
  assert.ok(s.total >= 1);
  const one = (await shop.get('/api/search/suggest?q=a')).data;
  assert.deepEqual(one.products, [], 'one letter is not searched');
  const cat = boot.categories[0];
  assert.ok((await shop.get('/api/search/suggest?q=' + encodeURIComponent(cat.name.slice(0, 6)))).data.categories.some((c) => c.slug === cat.slug));
});

test('product reviews: sent from the product page, shown only after publishing, with real stars', async () => {
  const c = new Client();
  const r = await c.post('/api/reviews', { name: 'Reviewer', text: 'My son loves this robot.', rating: 4, title: 'Great', product: state.product.slug });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal((await new Client().post('/api/reviews', { name: 'X', text: 'Some text here', rating: 5, product: 'no-such-toy-' + tag })).status, 400, 'unknown product refused');
  let d = (await shop.get('/api/products/' + state.product.slug)).data;
  assert.equal(d.reviews.items.length, 0, 'not shown before the shop publishes it');
  const list = (await a.get('/api/admin/reviews')).data.items;
  const mine = list.find((x) => x.product_slug === state.product.slug && x.text === 'My son loves this robot.');
  assert.ok(mine, 'review is in the admin list, linked to the product');
  assert.equal(mine.published, false);
  assert.equal((await a.put('/api/admin/reviews/' + mine.id, { ...mine, product: state.product.slug, published: true })).status, 200);
  d = (await shop.get('/api/products/' + state.product.slug)).data;
  assert.equal(d.reviews.items.length, 1);
  assert.equal(d.reviews.summary.average, 4);
  assert.deepEqual(d.reviews.summary.counts, [0, 1, 0, 0, 0]);
  assert.deepEqual(d.product.rating, { average: 4, count: 1 });
  const seo = (await shop.get('/api/seo?path=' + encodeURIComponent('/product/' + state.product.slug))).data;
  assert.equal(seo.data.find((x) => x['@type'] === 'Product').aggregateRating.reviewCount, 1);
});

test('frequently bought together: from real orders only; delete safeguard for toys in orders', async () => {
  const other = (await shop.get('/api/products?stock=in&limit=40')).data.items.find((p) => p.id !== state.product.id && p.stock >= 2);
  assert.equal((await shop.get('/api/products/' + state.product.slug)).data.together.length, 0, 'nothing before any order');
  const o = await new Client().post('/api/orders', { customer: customer(), items: [{ id: state.product.id, qty: 1 }, { id: other.id, qty: 1 }], payment_option: 'cod' });
  assert.equal(o.status, 201, JSON.stringify(o.data));
  const together = (await shop.get('/api/products/' + state.product.slug)).data.together;
  assert.ok(together.some((p) => p.id === other.id), 'the other toy of that order');

  const del = await a.del('/api/admin/products/' + state.product.id);
  assert.equal(del.status, 409, 'a toy in orders is not deleted at the first request');
  assert.match(del.data.error, /in 1 order/);
  // tidy up: cancel the order (stock goes back), then delete with the second confirmation
  const id = (await a.get('/api/admin/orders?q=' + encodeURIComponent(o.data.number))).data.items[0].id;
  assert.equal((await a.put('/api/admin/orders/' + id, { status: 'cancelled' })).status, 200);
  assert.equal((await a.del('/api/admin/products/' + state.product.id + '?force=1')).status, 200);
  assert.equal((await shop.get('/api/products/' + state.product.slug)).status, 404);
  assert.equal((await a.del('/api/admin/brands/' + state.brand.id)).status, 200);
});

test('wish list: visitors get { guest: true }; customers keep it with their account', async (t) => {
  const g = await new Client().get('/api/account/wishlist');
  assert.equal(g.status, 200);
  assert.equal(g.data.guest, true);
  assert.equal((await new Client().post('/api/account/wishlist', { ids: [1] })).status, 401, 'changing needs an account');
  if (!(await mockAvailable()) && boot.otp) return t.skip('mock SMTP not running');
  const c = new Client(); const email = `wish-${tag}@example.com`;
  const form = { name: 'Wish Tester', email, phone: '03001234567', password: 'wish-password-123' };
  if (boot.otp) {
    assert.equal((await c.post('/api/account/register/start', form)).status, 200);
    const mail = await waitForMail(email, /code/i);
    assert.equal((await c.post('/api/account/register/verify', { email, code: (mail.text.match(/\b(\d{6})\b/) || [])[1] })).status, 201);
  } else assert.equal((await c.post('/api/account/register', form)).status, 201);
  const items = (await shop.get('/api/products?stock=in&limit=3')).data.items;
  let r = await c.post('/api/account/wishlist', { ids: [items[0].id, items[1].id, 99999999] });
  assert.equal(r.status, 200);
  assert.deepEqual(new Set(r.data.ids), new Set([items[0].id, items[1].id]), 'only real toys are saved');
  r = await c.post('/api/account/wishlist', { ids: [items[0].id] });
  assert.equal(r.data.ids.length, 2, 'adding again does not duplicate');
  r = await c.del('/api/account/wishlist/' + items[0].id);
  assert.deepEqual(r.data.ids, [items[1].id]);
  assert.deepEqual((await c.get('/api/account/wishlist')).data.ids, [items[1].id]);
});

test('starter catalogue import: running it again adds nothing and changes nothing', async (t) => {
  const url = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) return t.skip('set TEST_DATABASE_URL to the test database to check the importer');
  const env = { ...process.env, DATABASE_URL: url };
  await run('node', ['backend/scripts/import-catalog.js'], { env });
  const before = (await shop.get('/api/products?q=ZKC-&limit=1')).data.total;
  const again = await run('node', ['backend/scripts/import-catalog.js'], { env });
  assert.match(again.stdout, /Added: 0 categories, 0 toys, 0 photos/);
  assert.equal((await shop.get('/api/products?q=ZKC-&limit=1')).data.total, before);
  assert.ok(before >= 200, 'at least 200 starter toys');
});
