// Admin files, uploaded photos, robots.txt, the sitemap and the "page not found" page for backend paths.
const path = require('path');
const express = require('express');
const config = require('../config');
const { query } = require('../db');
const { asyncHandler: h } = require('../utils/errors');
const platform = require('../platform');
const storage = require('../services/storage');

const r = express.Router();
const pub = config.publicDir;

// Page addresses: the same rules as in the browser (public/assets/js/addresses.js)
const ADDR = require('../../public/assets/js/addresses');
const TEXT = Object.fromEntries(Object.entries(ADDR.INFO).map(([slug, [file]]) => [slug, file.replace(/\.html$/, '')]));

// The customer store pages (home, shop, products, checkout…) are the Next.js app in src/app. On Cloudflare the Worker
// (worker/index.js) sends them there and also redirects old addresses (/p/…, /pages/….html) to the clean ones.
// This router only answers the backend paths: admin, uploaded photos, media, robots.txt and the sitemap.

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
r.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /admin/\nDisallow: /api/\nDisallow: /pay/\nDisallow: /checkout\nDisallow: /order/\nDisallow: /account\nDisallow: /login\nDisallow: /register\nDisallow: /forgot-password\nDisallow: /reset-password\nDisallow: /wishlist\nDisallow: /shop?q=\nSitemap: ${config.baseUrl}/sitemap.xml\n`));
r.get('/sitemap.xml', h(async (req, res) => {
  const [prods, cats, pages, brands] = await Promise.all([
    query('SELECT slug, updated_at FROM products WHERE active=TRUE ORDER BY id'),
    query('SELECT slug FROM categories WHERE active=TRUE ORDER BY position, id'),
    query('SELECT slug, updated_at FROM pages'),
    require('../services/catalog').listBrands(),
  ]);
  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
  const pageDate = Object.fromEntries(pages.rows.map((p) => [p.slug, p.updated_at]));
  const u = (loc, mod) => `<url><loc>${config.baseUrl}${loc.replace(/&/g, '&amp;')}</loc>${mod ? `<lastmod>${day(mod)}</lastmod>` : ''}</url>`;
  const urls = [u('/'), u('/shop'),
    ...Object.keys(TEXT).map((slug) => u(ADDR.url.page(slug), pageDate[slug])),
    ...cats.rows.map((c) => u(ADDR.url.category(c.slug))),
    ...brands.filter((b) => b.product_count > 0).map((b) => u(ADDR.url.brand(b.slug))),
    ...prods.rows.map((p) => u(ADDR.url.product(p.slug), p.updated_at))];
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
