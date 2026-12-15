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

// Page addresses: the same rules as in the browser (public/assets/js/addresses.js)
const ADDR = require('../../public/assets/js/addresses');
const TEXT = Object.fromEntries(Object.entries(ADDR.INFO).map(([slug, [file]]) => [slug, file.replace(/\.html$/, '')]));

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
// Clean addresses (/product/teddy, /category/soft-toys, /about…) are answered with their page file. Old or short
// addresses (/pages/product-details.html?p=teddy, /p/teddy, /c/soft-toys, /page/about…) get a permanent redirect (301)
// to the clean address, so old links and search results keep working and count for the clean address.
const storePage = h(async (req, res, next) => {
  const at = ADDR.parse(req.originalUrl);
  if (!at) return next();
  const cleanUrl = ADDR.clean(at.file, at.params);
  const cleanPath = cleanUrl.split('?')[0];
  if (req.path !== cleanPath && decodeURIComponent(req.path) !== decodeURIComponent(cleanPath)) {
    // order pages carry a private link code: temporary redirect, so it is not remembered by browsers or search engines
    return res.redirect(at.file === 'pages/order.html' ? 302 : 301, cleanUrl);
  }
  const file = at.file;
  const html = await readPage(req, file);
  if (html === null) return next();
  let meta = null;
  try { meta = await seo.forPage(file, Object.fromEntries(at.params)); } catch (e) { console.error('SEO tags skipped:', e.message); }
  res.status(meta && meta.status ? meta.status : 200).set('Content-Type', 'text/html; charset=utf-8').set('Cache-Control', 'no-cache');
  res.send(seo.inject(html, meta));
});
r.get('*', storePage);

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
r.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /admin/\nDisallow: /api/\nDisallow: /pay/\nDisallow: /checkout\nDisallow: /order/\nDisallow: /account\nDisallow: /login\nDisallow: /register\nDisallow: /forgot-password\nDisallow: /reset-password\nDisallow: /shop?q=\nSitemap: ${config.baseUrl}/sitemap.xml\n`));
r.get('/sitemap.xml', h(async (req, res) => {
  const [prods, cats, pages] = await Promise.all([
    query('SELECT slug, updated_at FROM products WHERE active=TRUE ORDER BY id'),
    query('SELECT slug FROM categories WHERE active=TRUE ORDER BY position, id'),
    query('SELECT slug, updated_at FROM pages'),
  ]);
  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
  const pageDate = Object.fromEntries(pages.rows.map((p) => [p.slug, p.updated_at]));
  const u = (loc, mod) => `<url><loc>${config.baseUrl}${loc.replace(/&/g, '&amp;')}</loc>${mod ? `<lastmod>${day(mod)}</lastmod>` : ''}</url>`;
  const urls = [u('/'), u('/shop'),
    ...Object.keys(TEXT).map((slug) => u(ADDR.url.page(slug), pageDate[slug])),
    ...cats.rows.map((c) => u(ADDR.url.category(c.slug))),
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
