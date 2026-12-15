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

// Store pages (home, products, categories, information pages…): sent with their own title, description, canonical
// link and structured data for search engines (backend/services/seo.js). If the shop data cannot be read, the page
// is still sent, just without these extras.
const fs = require('fs');
const seo = require('../services/seo');
async function readPage(req, file) {
  if (platform.isWorkers) {
    const page = await platform.bindings.ASSETS.fetch(new Request(new URL('/' + file, `https://${req.get('host') || 'localhost'}`)));
    return page.status === 200 ? page.text() : null;
  }
  try { return await fs.promises.readFile(path.join(pub, file), 'utf8'); } catch (e) { return null; }
}
const storePage = h(async (req, res, next) => {
  const file = req.path === '/' || req.path === '/index.html' ? 'index.html' : req.path.slice(1);
  if (!/^(index|pages\/[a-z0-9-]+)\.html$/.test(file) || file === 'pages/404.html') return next();
  const html = await readPage(req, file);
  if (html === null) return next();
  let meta = null;
  try { meta = await seo.forPage(file, req.query); } catch (e) { console.error('SEO tags skipped:', e.message); }
  res.status(meta && meta.status ? meta.status : 200).set('Content-Type', 'text/html; charset=utf-8').set('Cache-Control', 'no-cache');
  res.send(seo.inject(html, meta));
});
r.get(['/', '/index.html', /^\/pages\/[a-z0-9-]+\.html$/], storePage);

// Cloudflare: the admin login is a folder (/admin/) – send its index.html (on the Node.js server express.static does this)
if (platform.isWorkers) {
  r.get('/admin/', h(async (req, res) => {
    const page = await platform.bindings.ASSETS.fetch(new Request(new URL('/admin/index.html', `https://${req.get('host') || 'localhost'}`)));
    res.status(page.status).set('Content-Type', 'text/html; charset=utf-8').set('Cache-Control', 'no-cache');
    res.send(await page.text());
  }));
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
r.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /admin/\nDisallow: /api/\nDisallow: /pay/\nDisallow: /pages/checkout.html\nDisallow: /pages/order.html\nDisallow: /pages/account.html\nDisallow: /pages/login.html\nDisallow: /pages/register.html\nDisallow: /pages/forgot-password.html\nDisallow: /pages/reset-password.html\nSitemap: ${config.baseUrl}/sitemap.xml\n`));
r.get('/sitemap.xml', h(async (req, res) => {
  const [prods, cats, pages] = await Promise.all([
    query('SELECT slug, updated_at FROM products WHERE active=TRUE ORDER BY id'),
    query('SELECT slug FROM categories WHERE active=TRUE ORDER BY position, id'),
    query('SELECT slug, updated_at FROM pages'),
  ]);
  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
  const pageDate = Object.fromEntries(pages.rows.map((p) => [p.slug, p.updated_at]));
  const u = (loc, mod) => `<url><loc>${config.baseUrl}${loc.replace(/&/g, '&amp;')}</loc>${mod ? `<lastmod>${day(mod)}</lastmod>` : ''}</url>`;
  const urls = [u('/'), u('/pages/shop.html'),
    ...Object.entries(TEXT).map(([slug, f]) => u(`/pages/${f}.html`, pageDate[slug])),
    ...cats.rows.map((c) => u(`/pages/category.html?c=${encodeURIComponent(c.slug)}`)),
    ...prods.rows.map((p) => u(`/pages/product-details.html?p=${encodeURIComponent(p.slug)}`, p.updated_at))];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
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
