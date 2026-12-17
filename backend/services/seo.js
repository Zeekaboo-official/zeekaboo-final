// SEO for the store pages. The page files in public/ are small shells drawn by JavaScript, so on their own every page
// would have the same title and description. Before a store page is sent, this adds what search engines read:
//   • a title and meta description of its own (product, category, information page…)
//   • a canonical link (one address per page; filters, sorting and tracking parameters are left out)
//   • Open Graph / Twitter tags (title, description, photo when the product has one)
//   • structured data (JSON-LD): Organization + WebSite (home), Product + Offer + BreadcrumbList (products),
//     CollectionPage + BreadcrumbList (categories), BreadcrumbList (information pages)
//   • "noindex" for search results and pages that do not exist
// Everything comes from the real shop data (Admin → Products / Categories / Brands / Pages / Settings). Star ratings
// are added to a product only from its own published reviews with stars (never made up). Used by GET /api/seo.
const config = require('../config');
const { query } = require('../db');
const catalog = require('./catalog');
const { getSettings } = require('./settings');
const { withoutWhatsappOrdering } = require('../utils/helpers');
const ADDR = require('../../public/assets/js/addresses'); // clean page addresses

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clip = (s, n = 158) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
const abs = (u) => (!u ? '' : /^https?:\/\//.test(u) ? u : config.baseUrl + (u.startsWith('/') ? u : '/' + u));
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const crumbs = (list) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(url) })) });

// Information pages: file → page slug in the database
const INFO = { 'about.html': 'about', 'contact.html': 'contact', 'shipping.html': 'shipping', 'returns.html': 'returns', 'privacy-policy.html': 'privacy', 'terms-conditions.html': 'terms' };
const AGE = (a) => (a === '9+' ? '9+ years' : `${a} years`);

// Returns { status, title, description, canonical, robots, image, type, data[] } for a store page, or null to leave it as it is
async function forPage(file, q) {
  const s = await getSettings();
  const store = s.storeName || 'Zeekaboo';
  const home = { title: (s.seo && s.seo.title) || `${store} | ${s.tagline || 'Toys, games and gifts'}`, description: clip((s.seo && s.seo.description) || `${store}: toys, games and gifts for kids of every age. Delivery across Pakistan${s.address ? `, or visit our store in ${s.address}` : ''}.`) };

  if (file === 'index.html') {
    const sameAs = Object.values(s.social || {}).filter((u) => /^https:\/\//.test(u));
    const org = { '@context': 'https://schema.org', '@type': 'Organization', name: store, url: config.baseUrl + '/', logo: abs('/assets/images/logo.svg') };
    if (sameAs.length) org.sameAs = sameAs;
    if (s.email) org.email = s.email;
    if (s.phone) org.contactPoint = { '@type': 'ContactPoint', telephone: s.phone, contactType: 'customer service', areaServed: 'PK' };
    if (s.address) org.address = { '@type': 'PostalAddress', streetAddress: s.address, addressCountry: 'PK' };
    const site = { '@context': 'https://schema.org', '@type': 'WebSite', name: store, url: config.baseUrl + '/', potentialAction: { '@type': 'SearchAction', target: `${config.baseUrl}/shop?q={search_term_string}`, 'query-input': 'required name=search_term_string' } };
    return { ...home, canonical: config.baseUrl + '/', type: 'website', data: [org, site] };
  }

  if (file === 'pages/product-details.html') {
    const p = q.p ? await catalog.getProduct(q.p) : null;
    if (!p) return { status: 404, title: `Product not found | ${store}`, description: home.description, robots: 'noindex' };
    const url = config.baseUrl + ADDR.url.product(p.slug);
    const imgs = (p.images || []).map((i) => abs(i.large));
    const desc = clip((p.seo && p.seo.description) || p.description || `${p.name}${p.ages && p.ages.length ? ` for ages ${p.ages.map(AGE).join(', ')}` : ''}. Rs ${p.price.toLocaleString('en-US')} at ${store}, delivered across Pakistan.`);
    const prod = {
      '@context': 'https://schema.org', '@type': 'Product', name: p.name, url, description: clip(p.description || desc, 5000),
      offers: { '@type': 'Offer', url, priceCurrency: 'PKR', price: String(p.price), availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: store } },
    };
    if (imgs.length) prod.image = imgs;
    if (p.category) prod.category = p.subcategory ? `${p.category.name} > ${p.subcategory.name}` : p.category.name;
    if (p.sku) prod.sku = p.sku;
    if (p.brand) prod.brand = { '@type': 'Brand', name: p.brand.name };
    if (p.rating && p.rating.count > 0) prod.aggregateRating = { '@type': 'AggregateRating', ratingValue: String(p.rating.average), reviewCount: p.rating.count, bestRating: '5', worstRating: '1' };
    const bc = [['Home', '/']].concat(p.category ? [[p.category.name, ADDR.url.category(p.category.slug)]] : [['All toys', '/shop']]).concat([[p.name, url]]);
    return { title: (p.seo && p.seo.title) || `${p.name} | ${store}`, description: desc, canonical: url, image: imgs[0], type: 'product', data: [prod, crumbs(bc)] };
  }

  if (file === 'pages/brand.html') {
    const b = q.b ? await catalog.getBrand(q.b) : null;
    if (!b) return { status: 404, title: `Brand not found | ${store}`, description: home.description, robots: 'noindex' };
    const url = config.baseUrl + ADDR.url.brand(b.slug);
    const desc = clip(b.description ? `${b.description} Shop ${b.product_count} ${b.name} toys at ${store}, delivered across Pakistan.` : `Shop ${b.product_count} ${b.name} toys at ${store}, delivered across Pakistan.`);
    const filtered = Object.keys(q).some((k) => k !== 'b');
    return {
      title: `${b.name} toys | ${store}`, description: desc, canonical: url, type: 'website', robots: filtered ? 'noindex, follow' : '', image: b.logo ? abs(b.logo) : undefined,
      data: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${b.name} toys`, url, description: desc }, crumbs([['Home', '/'], ['All toys', '/shop'], [b.name, url]])],
    };
  }

  if (file === 'pages/category.html') {
    const c = q.c ? (await query('SELECT c.slug, c.name, c.description, (SELECT COUNT(*)::int FROM products p WHERE p.category_id=c.id AND p.active) AS n FROM categories c WHERE c.slug=$1 AND c.active', [String(q.c).slice(0, 80)])).rows[0] : null;
    if (!c) return { status: 404, title: `Category not found | ${store}`, description: home.description, robots: 'noindex' };
    const url = config.baseUrl + ADDR.url.category(c.slug);
    const desc = clip(c.description ? `${c.description} Shop ${c.n} ${c.name.toLowerCase()} at ${store}, delivered across Pakistan.` : `Shop ${c.n} ${c.name.toLowerCase()} at ${store}, delivered across Pakistan.`);
    const filtered = Object.keys(q).some((k) => k !== 'c');
    return {
      title: `${c.name} | ${store}`, description: desc, canonical: url, type: 'website', robots: filtered ? 'noindex, follow' : '',
      data: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.name, url, description: desc }, crumbs([['Home', '/'], ['All toys', '/shop'], [c.name, url]])],
    };
  }

  if (file === 'pages/shop.html') {
    const url = `${config.baseUrl}/shop`;
    if (q.q) return { title: `Search: ${clip(q.q, 60)} | ${store}`, description: home.description, canonical: url, robots: 'noindex, follow' };
    const filtered = Object.keys(q).length > 0;
    return { title: `All toys | ${store}`, description: clip(`Shop all toys, games and gifts at ${store}: baby toys, learning & STEM, dolls, cars, ride-ons, puzzles and more. Delivery across Pakistan.`), canonical: url, robots: filtered ? 'noindex, follow' : '', data: [crumbs([['Home', '/'], ['All toys', url]])] };
  }

  const name = file.replace(/^pages\//, '');
  if (INFO[name]) {
    const pg = (await query('SELECT title, body FROM pages WHERE slug=$1', [INFO[name]])).rows[0];
    if (!pg) return null;
    const url = config.baseUrl + ADDR.clean(file, {});
    const desc = name === 'contact.html'
      ? clip(`Contact ${store}: ${[s.phone, s.email].filter(Boolean).join(', ')}${s.address ? `. Visit our store: ${s.address}` : ''}.`)
      : clip(withoutWhatsappOrdering(pg.body));
    return { title: `${pg.title} | ${store}`, description: desc, canonical: url, data: [crumbs([['Home', '/'], [pg.title, url]])] };
  }
  // other information pages made in Admin → Pages (/page/<web-name>)
  if (file === 'pages/page.html' && q.slug) {
    const pg = (await query('SELECT title, body FROM pages WHERE slug=$1', [String(q.slug)])).rows[0];
    if (!pg) return { status: 404, title: `Page not found | ${store}`, description: home.description, robots: 'noindex' };
    const url = config.baseUrl + ADDR.url.page(String(q.slug));
    return { title: `${pg.title} | ${store}`, description: clip(withoutWhatsappOrdering(pg.body)), canonical: url, data: [crumbs([['Home', '/'], [pg.title, url]])] };
  }
  return null;
}

// Puts the tags into the page's <head>
function inject(html, m) {
  if (!m) return html;
  const tags = [
    m.robots ? `<meta name="robots" content="${esc(m.robots)}">` : '',
    m.canonical ? `<link rel="canonical" href="${esc(m.canonical)}">` : '',
    `<meta property="og:site_name" content="Zeekaboo">`,
    `<meta property="og:type" content="${esc(m.type || 'website')}">`,
    `<meta property="og:title" content="${esc(m.title)}">`,
    `<meta property="og:description" content="${esc(m.description)}">`,
    m.canonical ? `<meta property="og:url" content="${esc(m.canonical)}">` : '',
    m.image ? `<meta property="og:image" content="${esc(m.image)}">` : '',
    `<meta name="twitter:card" content="${m.image ? 'summary_large_image' : 'summary'}">`,
    ...(m.data || []).map(ld),
  ].filter(Boolean).join('\n');
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(m.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(m.description)}">\n${tags}`);
}

// Tags are kept for 60 seconds per page address (cleared when anything is saved in the admin panel)
const cache = new Map();
async function cachedForPage(file, q) {
  const key = file + '?' + new URLSearchParams(q).toString();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 60000) return hit.m;
  const m = await forPage(file, q);
  if (cache.size > 2000) cache.clear();
  cache.set(key, { m, at: Date.now() });
  return m;
}
function clearCache() { cache.clear(); }

module.exports = { forPage: cachedForPage, inject, clearCache };
