// Public shop API: start-up data, products, pages, cart prices, placing and viewing orders, tracking.
const { query } = require('../db');
const { getSettings } = require('../services/settings');
const { listBanners } = require('../services/banners');
const catalog = require('../services/catalog');
const orders = require('../services/orders');
const notify = require('../services/notifications');
const newsletter = require('../services/newsletter');
const contact = require('../services/contact');
const reviews = require('../services/reviews');
const otp = require('../services/otp');
const { processProof } = require('../services/storage');
const { str, normalizePhone, safeEqual, withoutWhatsappOrdering } = require('../utils/helpers');
const { HttpError } = require('../utils/errors');

// Everything the store pages need to start (same shape the front end used in the demo)
async function bootData() {
  const s = await getSettings();
  const [cats, slides, ages, sales, nProducts, revs, revSummary] = await Promise.all([catalog.listCategories(), listBanners(), catalog.categoryAges(), catalog.hasSales(), catalog.countActive(), reviews.published(), reviews.summary()]);
  const AGE_ORDER = ['0-2', '3-5', '6-8', '9+'];
  return {
    settings: {
      storeName: s.storeName, tagline: s.tagline, whatsapp: s.whatsapp, phone: s.phone, email: s.email,
      address: s.address, mapsQuery: s.mapsQuery, hours: s.hours,
      // ordering is only through the website: top-bar messages about WhatsApp are left out
      announcements: (s.announcements || []).filter((m) => !/whats\s*app/i.test(m)),
      // the same for older slide texts (e.g. "Message us on WhatsApp…")
      social: s.social,
      delivery: s.delivery, cities: s.cities, slides: slides.map((x) => ({ ...x, text: withoutWhatsappOrdering(x.text, true), sticker: withoutWhatsappOrdering(x.sticker, true) })), lowStockAlert: s.lowStockAlert, seo: s.seo, videos: s.videos || [],
      // Home page numbers section: only sent when the owner has switched it on in Admin → Settings
      // custom figures only when the owner switched them on; otherwise the section uses the live counts below
      stats: s.stats && s.stats.enabled ? { title: s.stats.title, items: s.stats.items.filter((x) => x.value) } : null,
      statsHidden: Boolean(s.stats && s.stats.hidden),
    },
    paymentMethods: orders.paymentMethods(s),
    // Every payment choice switched on in the admin panel, with whether it can be used yet (PayFast keys / bank details present)
    paymentOptions: orders.paymentOptions(s),
    hasSales: sales,
    // email codes for sign-up / log in (only when email sending is set up)
    otp: otp.enabled(),
    // live counts for the home page numbers section (active products and categories)
    counts: { products: nProducts, categories: cats.length },
    // customer reviews added by the owner (Admin → Customers → Reviews)
    reviews: revs, reviewSummary: revSummary,
    // Shown at checkout when "Bank transfer" is chosen (the same details appear on the order page)
    bankAccounts: orders.paymentMethods(s).includes('bank') ? s.bankAccounts : '',
    provinces: orders.PROVINCES,
    categories: cats.map((c) => ({ slug: c.slug, name: c.name, description: c.description, art: c.art, color: c.color, extra: c.extra_art, image: c.image, count: c.product_count,
      ages: AGE_ORDER.filter((a) => (ages.get(c.id) || new Set()).has(a)) })),
  };
}

// The start-up data is the same for every visitor, so it is kept in memory for a short time instead of being read from
// the database on every page view (this is what made each page wait). Fresh for 20 s; after that the saved copy is
// still sent at once while a new one is read in the background (at most 5 minutes old). Changes made in the admin
// panel clear it straight away (backend/controllers/admin/*: catalogChanged()).
let bootCache = null; let bootAt = 0; let bootBusy = null;
const FRESH = 20000; const STALE = 300000;
function refreshBoot() {
  if (!bootBusy) bootBusy = bootData().then((d) => { bootCache = d; bootAt = Date.now(); return d; }).finally(() => { bootBusy = null; });
  return bootBusy;
}
async function cachedBoot() {
  const age = Date.now() - bootAt;
  if (bootCache && age < FRESH) return bootCache;
  if (bootCache && age < STALE) { require('../platform').background(refreshBoot().catch((e) => console.error('Boot refresh failed:', e.message))); return bootCache; }
  return refreshBoot();
}
exports.clearBootCache = () => { bootCache = null; bootAt = 0; homeCache = null; homeAt = 0; };

// Everything the home page shows, in one request (was 4 separate requests), cached like the start-up data.
//   featured / offers / fresh / best: product rows; categories: up to 8 toys per category for the category rows;
//   promo: real figures for the banners (number of toys on offer, biggest real discount, newest toys).
let homeCache = null; let homeAt = 0; let homeBusy = null;
async function homeData() {
  const AGES = ['0-2', '3-5', '6-8', '9+'];
  const [featured, offers, fresh, best, cats, newOnes, trending, recent, all, ...byAge] = await Promise.all([
    catalog.listProducts({ type: 'featured', sort: 'featured', limit: 8 }),
    catalog.listProducts({ type: 'sale', stock: 'in', sort: 'featured', limit: 12 }),
    catalog.listProducts({ sort: 'new', limit: 24 }),
    catalog.hasSales().then((y) => (y ? catalog.listProducts({ type: 'best', sort: 'best', limit: 8 }) : { items: [] })),
    catalog.listCategories(),
    catalog.listProducts({ type: 'new', limit: 1 }),
    catalog.listProducts({ type: 'trending', sort: 'trending', limit: 8 }),
    catalog.listProducts({ sort: 'new', limit: 8 }),
    catalog.listProducts({ sort: 'featured', limit: 8 }),
    ...AGES.map((a) => catalog.listProducts({ age: a, sort: 'featured', limit: 8 })),
  ]);
  const byCat = await Promise.all(cats.filter((c) => Number(c.product_count) >= 1).map((c) => catalog.listProducts({ cat: c.slug, sort: 'featured', limit: 8 }).then((r) => [c.slug, r.items])));
  const off = offers.items.map((p) => Math.round((1 - p.price / p.compare_at) * 100));
  return {
    featured: featured.items, offers: offers.items, fresh: fresh.items, best: best.items,
    trending: trending.items, recent: recent.items, all: all.items, allCount: all.total,
    ages: Object.fromEntries(AGES.map((a, i) => [a, byAge[i].items])),
    categories: Object.fromEntries(byCat),
    promo: { saleCount: offers.total, maxOff: off.length ? Math.max(...off) : 0, newCount: newOnes.total },
  };
}
exports.home = async (req, res) => {
  const age = Date.now() - homeAt;
  if (!homeCache || age > STALE) { if (!homeBusy) homeBusy = homeData().then((d) => { homeCache = d; homeAt = Date.now(); }).finally(() => { homeBusy = null; }); await homeBusy; }
  else if (age > FRESH && !homeBusy) { homeBusy = homeData().then((d) => { homeCache = d; homeAt = Date.now(); }).finally(() => { homeBusy = null; }); require('../platform').background(homeBusy.catch((e) => console.error('Home refresh failed:', e.message))); }
  res.set('Cache-Control', 'no-cache');
  res.json(homeCache);
};

exports.boot = async (req, res) => { res.set('Cache-Control', 'no-cache'); res.json(await cachedBoot()); };

// Loaded with <script src="/api/boot.js"> before the page scripts, so pages start without waiting
exports.bootScript = async (req, res) => {
  const data = JSON.stringify(await cachedBoot()).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
  res.set('Content-Type', 'application/javascript; charset=utf-8');
  res.set('Cache-Control', 'no-cache');
  res.send(`window.ZK_BOOT=${data};`);
};

exports.products = async (req, res) => { res.set('Cache-Control', 'no-cache'); res.json(await catalog.listProducts(req.query)); };

exports.product = async (req, res) => {
  const p = await catalog.getProduct(req.params.slug);
  if (!p) throw new HttpError('Product not found', 404);
  // "You may also like": toys from the same category first, topped up with top picks so the row has 4 toys
  const related = p.category ? (await catalog.listProducts({ cat: p.category.slug, exclude: p.id, limit: 4 })).items : [];
  if (related.length < 4) {
    const more = (await catalog.listProducts({ exclude: p.id, sort: 'featured', stock: 'in', limit: 12 })).items;
    for (const x of more) { if (related.length >= 4) break; if (!related.some((r) => r.id === x.id)) related.push(x); }
  }
  res.set('Cache-Control', 'no-cache');
  res.json({ product: p, related });
};

exports.page = async (req, res) => {
  const r = await query('SELECT slug, title, body, updated_at FROM pages WHERE slug=$1', [str(req.params.slug, 80)]);
  if (!r.rows[0]) throw new HttpError('Page not found', 404);
  res.json({ ...r.rows[0], body: withoutWhatsappOrdering(r.rows[0].body) });
};

exports.quote = async (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  if (!items.length) return res.json({ lines: [], subtotal: 0, discount: 0, deliveryFee: 0, total: 0 });
  res.json(await orders.quote({ items, city: req.body.city, coupon: req.body.coupon }));
};

exports.placeOrder = async (req, res) => {
  const { order, items, duplicate } = await orders.createOrder(req.body || {}, { customerId: req.customer ? req.customer.id : null });
  if (!duplicate) notify.orderPlaced(order, items);
  const t = encodeURIComponent(order.access_token);
  const next = order.payment_method === 'payfast' && order.payment_status !== 'paid'
    ? `/pay/payfast/${encodeURIComponent(order.number)}?t=${t}`
    : `/order/${encodeURIComponent(order.number)}?t=${t}`;
  res.status(duplicate ? 200 : 201).json({ number: order.number, token: order.access_token, next, duplicate });
};

exports.order = async (req, res) => {
  const o = await orders.getOrderPublic(req.params.number, String(req.query.t || ''));
  if (!o) throw new HttpError('Order not found', 404);
  res.set('Cache-Control', 'no-store');
  res.json({ order: o, bankAccounts: o.payment_method === 'bank' ? (await getSettings()).bankAccounts : '' });
};

// Bank / wallet transfer: the customer sends the transaction ID and/or a screenshot
exports.transferProof = async (req, res) => {
  const o = (await query('SELECT * FROM orders WHERE number=$1', [str(req.params.number, 40)])).rows[0];
  const t = String(req.body.t || req.query.t || '');
  if (!o || !safeEqual(o.access_token, t)) throw new HttpError('Order not found', 404);
  if (o.payment_method !== 'bank') throw new HttpError('This order does not use bank transfer.');
  if (o.payment_status === 'paid') throw new HttpError('This order is already paid.');
  if (o.status === 'cancelled') throw new HttpError('This order was cancelled.');
  const ref = str(req.body.ref, 80);
  if (!ref && !req.file) throw new HttpError('Please enter the transaction ID or attach a screenshot.');
  const proof = req.file ? await processProof(req.file.buffer) : null;
  await orders.addTransferProof(o, ref, proof);
  notify.transferProofSent(o);
  res.json({ ok: true });
};

exports.track = async (req, res) => {
  const number = str(req.query.number, 40).toUpperCase();
  const phone = normalizePhone(req.query.phone);
  if (!number || !phone) throw new HttpError('Please enter your order number and mobile number.');
  const o = (await query('SELECT number, access_token FROM orders WHERE number=$1 AND phone=$2', [number, phone])).rows[0];
  if (!o) throw new HttpError('We could not find an order with these details.', 404);
  res.json({ number: o.number, token: o.access_token });
};

// Footer newsletter form. Saving the same email twice is not an error: the customer is told they are already on the list.
exports.subscribe = async (req, res) => {
  if (req.body && req.body.website) return res.json({ ok: true, already: false }); // hidden field filled in = a spam bot; ignore quietly
  const r = await newsletter.subscribe(req.body && req.body.email, 'footer');
  res.status(r.already ? 200 : 201).json({ ok: true, already: r.already });
};

// Contact page form: saved for the admin panel (and emailed to the shop when SMTP is set up)
exports.contact = async (req, res) => {
  if (req.body && req.body.website) return res.status(201).json({ ok: true }); // hidden field filled in = a spam bot
  await contact.create(req.body || {});
  res.status(201).json({ ok: true });
};

// Customer feedback form on the home page: saved as a review that is NOT shown until the owner publishes it in
// Admin → Customers → Reviews (so every published review is a real, checked one).
exports.submitReview = async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.status(201).json({ ok: true }); // hidden field filled in = a spam bot
  const rating = b.rating === '' || b.rating === undefined ? null : b.rating;
  if (rating === null) throw new HttpError('Please choose 1 to 5 stars.');
  await reviews.submit({ name: b.name, place: b.place, text: b.text, rating, title: b.title, order_number: b.order_number });
  res.status(201).json({ ok: true });
};

exports.bootData = bootData;
