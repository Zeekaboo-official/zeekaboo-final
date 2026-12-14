// Website files, uploaded photos, short addresses and the "page not found" page.
const path = require('path');
const express = require('express');
const config = require('../config');
const { query } = require('../db');
const { asyncHandler: h } = require('../utils/errors');
const platform = require('../platform');
const storage = require('../services/storage');

const r = express.Router();
const pub = config.publicDir;

// Short / old addresses (used in banners and links) → the page files
const TEXT = { shipping: 'shipping', returns: 'returns', privacy: 'privacy-policy', terms: 'terms-conditions', contact: 'contact', about: 'about' };
const qs = (req, extra) => { const p = new URLSearchParams(req.query); Object.entries(extra || {}).forEach(([k, v]) => p.set(k, v)); const s = p.toString(); return s ? '?' + s : ''; };
r.get(['/shop', '/search'], (req, res) => res.redirect(301, '/pages/shop.html' + qs(req)));
r.get('/c/:slug', (req, res) => res.redirect(301, '/pages/category.html' + qs(req, { c: req.params.slug })));
r.get('/p/:slug', (req, res) => res.redirect(301, '/pages/product-details.html' + qs(req, { p: req.params.slug })));
r.get('/order/:no', (req, res) => res.redirect(302, '/pages/order.html' + qs(req, { no: req.params.no })));
r.get('/checkout', (req, res) => res.redirect(302, '/pages/checkout.html'));
r.get('/track', (req, res) => res.redirect(302, '/pages/order-tracking.html'));
r.get('/account', (req, res) => res.redirect(302, '/pages/account.html'));
r.get('/page/:slug', (req, res) => res.redirect(301, TEXT[req.params.slug] ? `/pages/${TEXT[req.params.slug]}.html` : `/pages/page.html${qs(req, { slug: req.params.slug })}`));

// Cloudflare: the home page and the admin login are folders (/ and /admin/) – send their index.html
// (on the Node.js server express.static below does this)
if (platform.isWorkers) {
  const sendAsset = (file) => h(async (req, res) => {
    const page = await platform.bindings.ASSETS.fetch(new Request(new URL(file, `https://${req.get('host') || 'localhost'}`)));
    res.status(page.status).set('Content-Type', 'text/html; charset=utf-8').set('Cache-Control', 'no-cache');
    res.send(await page.text());
  });
  r.get('/', sendAsset('/index.html'));
  r.get('/admin/', sendAsset('/admin/index.html'));
  r.get('/admin', (req, res) => res.redirect(301, '/admin/'));
}

// Uploaded photos
if (platform.isWorkers) {
  // Cloudflare: photos in the R2 bucket (binding UPLOADS)
  r.get(/^\/uploads\/([\w\-./]+)$/, h(async (req, res) => {
    const obj = await storage.getR2(req.params[0]);
    if (!obj) return res.status(404).end();
    res.set('Content-Type', (obj.httpMetadata && obj.httpMetadata.contentType) || 'application/octet-stream');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.set('ETag', obj.httpEtag);
    res.send(Buffer.from(await obj.arrayBuffer()));
  }));
} else if (config.storage.driver === 'local') {
  r.use('/uploads', express.static(config.storage.localDir, { maxAge: '365d', immutable: true, index: false, dotfiles: 'deny', fallthrough: false }));
}
r.get(/^\/media\/([\w\-./]+)$/, h(async (req, res) => {
  const row = (await query('SELECT mime, data FROM media WHERE name=$1', [req.params[0]])).rows[0];
  if (!row) return res.status(404).end();
  res.set('Content-Type', row.mime);
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(row.data);
}));

// Robots and sitemap
r.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /admin/\nDisallow: /api/\nDisallow: /pay/\nDisallow: /pages/checkout.html\nDisallow: /pages/order.html\nDisallow: /pages/account.html\nSitemap: ${config.baseUrl}/sitemap.xml\n`));
r.get('/sitemap.xml', h(async (req, res) => {
  const [prods, cats] = await Promise.all([query('SELECT slug, updated_at FROM products WHERE active=TRUE'), query('SELECT slug FROM categories WHERE active=TRUE')]);
  const u = (loc) => `<url><loc>${config.baseUrl}${loc.replace(/&/g, '&amp;')}</loc></url>`;
  const urls = ['/', '/pages/shop.html', ...Object.values(TEXT).map((f) => `/pages/${f}.html`), ...cats.rows.map((c) => `/pages/category.html?c=${encodeURIComponent(c.slug)}`), ...prods.rows.map((p) => `/pages/product-details.html?p=${encodeURIComponent(p.slug)}`)];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u).join('')}</urlset>`);
}));

// The website files (HTML, CSS, JS, images, fonts).
// On Cloudflare they are served by Workers Static Assets (public/ folder, headers in public/_headers) before this code runs.
if (!platform.isWorkers) {
  r.use(express.static(pub, {
    index: 'index.html', dotfiles: 'ignore', extensions: ['html'],
    setHeaders(res, file) {
      if (file.endsWith('.html')) res.set('Cache-Control', 'no-cache');
      else res.set('Cache-Control', config.isProd ? 'public, max-age=3600' : 'no-cache');
    },
  }));
}

// Anything else: the store's "Peekaboo… nothing here!" page
r.use(h(async (req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
  if (platform.isWorkers) {
    const page = await platform.bindings.ASSETS.fetch(new Request(new URL('/pages/404.html', `https://${req.get('host') || 'localhost'}`)));
    res.status(404).set('Content-Type', 'text/html; charset=utf-8').set('Cache-Control', 'no-cache');
    return res.send(await page.text());
  }
  res.status(404).sendFile(path.join(pub, 'pages', '404.html'));
}));

module.exports = r;
