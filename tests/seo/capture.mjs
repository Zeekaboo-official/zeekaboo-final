// Records what search engines see on each kind of page: status, redirects, title, description, canonical,
// robots, Open Graph and structured data (JSON-LD) types.
//   node tests/seo/capture.mjs                       → prints JSON
//   node tests/seo/capture.mjs tests/baseline/x.json → saves it
// tests/seo/parity.test.mjs compares a running site with tests/baseline/seo-baseline.json (taken from the
// site before the storefront moved to Next.js), so the move does not lose anything search engines use.
import { writeFile } from 'node:fs/promises';
import { BASE } from '../support/client.mjs';

export async function urlsToCheck() {
  const products = (await (await fetch(BASE + '/api/products?limit=3&sort=name')).json()).items;
  const cats = (await (await fetch(BASE + '/api/boot')).json()).categories.filter((c) => c.count > 0).slice(0, 2);
  const p = products[0].slug; const c = cats[0].slug;
  return [
    '/', '/shop', '/shop?q=car', `/category/${c}`, `/category/${cats[1] ? cats[1].slug : c}`,
    `/product/${p}`, `/product/${products[1].slug}`,
    '/about', '/contact', '/shipping-delivery', '/returns-refunds', '/privacy-policy', '/terms-and-conditions',
    '/checkout', '/track-order', '/account', '/login', '/register', '/forgot-password', '/reset-password',
    '/order/ZK-NOPE?t=x',
    '/product/no-such-toy-xyz', '/category/no-such-category-xyz', '/no-such-page-xyz',
    // old addresses: must keep redirecting to the clean ones
    `/p/${p}`, `/c/${c}`, `/pages/product-details.html?p=${p}`, `/pages/category.html?c=${c}`, '/pages/shop.html',
    '/pages/about.html', '/page/about', '/track', '/search', '/index.html', '/shop/',
    '/robots.txt', '/sitemap.xml',
  ];
}

const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, 'i')); return m ? m[1] : null; };
// HTML entities as a browser reads them (&amp; &quot; &#39; &#x27; &lt; &gt; …), so differently-escaped text compares equal
const decode = (s) => s && s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function extract(html) {
  const out = { title: null, description: null, canonical: null, robots: null, og: {}, jsonld: [], h1: null };
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i); if (t) out.title = decode(t[1].trim());
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const name = (attr(tag, 'name') || '').toLowerCase(); const prop = (attr(tag, 'property') || '').toLowerCase();
    const content = decode(attr(tag, 'content'));
    if (name === 'description') out.description = content;
    if (name === 'robots') out.robots = content;
    if (prop.startsWith('og:')) out.og[prop] = content;
  }
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) if ((attr(tag, 'rel') || '').toLowerCase() === 'canonical') out.canonical = attr(tag, 'href');
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1]);
      const types = [].concat(j['@graph'] || j).map((x) => x['@type']).flat();
      out.jsonld.push(...types);
    } catch { out.jsonld.push('INVALID-JSON'); }
  }
  const h = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i); if (h) out.h1 = decode(h[1].replace(/<[^>]+>/g, '').trim()) || null;
  return out;
}

export async function capture(path) {
  const res = await fetch(BASE + path, { redirect: 'manual', headers: { Accept: 'text/html' } });
  const row = { path, status: res.status };
  const loc = res.headers.get('location');
  if (loc) row.location = loc.replace(BASE, '');
  const ct = res.headers.get('content-type') || '';
  if (res.status === 200 && ct.includes('text/html')) Object.assign(row, extract(await res.text()));
  else if (res.status === 200 && path === '/robots.txt') row.body = (await res.text()).trim();
  else if (res.status === 200 && path === '/sitemap.xml') row.urls = ((await res.text()).match(/<loc>/g) || []).length;
  else if (ct.includes('text/html')) { const x = extract(await res.text()); row.title = x.title; row.robots = x.robots; }
  return row;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = [];
  for (const u of await urlsToCheck()) rows.push(await capture(u));
  const json = JSON.stringify({ base: BASE, capturedAt: new Date().toISOString(), pages: rows }, null, 2);
  if (process.argv[2]) { await writeFile(process.argv[2], json + '\n'); console.log(`saved ${rows.length} pages to ${process.argv[2]}`); } else console.log(json);
}
