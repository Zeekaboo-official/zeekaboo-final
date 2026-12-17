/* Zeekaboo – page addresses (one file, used by the browser AND the server, so both always agree).

   Clean addresses shown to customers and search engines:
     /                             home
     /shop            /shop?q=…    all toys / search results
     /category/<web-name>          a category              (old: /c/<name>, /pages/category.html?c=<name>)
     /product/<web-name>           a product               (old: /p/<name>, /pages/product-details.html?p=<name>)
     /brand/<web-name>             a brand's toys
     /wishlist                     the visitor's wish list
     /about /contact /shipping-delivery /returns-refunds /privacy-policy /terms-and-conditions
     /page/<web-name>              other information pages made in Admin → Pages
     /checkout  /order/<number>  /track-order
     /account /login /register /forgot-password /reset-password

   Every old address still works: the server sends a permanent redirect (301) to the clean one, so links and search
   results that point to old addresses are not lost.
   Inside the store scripts links may still be written short ("/p/teddy", "/c/soft-toys", "/page/about"); links.js turns
   them into the clean addresses above. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ZK_ADDR = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // information pages: page web name (Admin → Pages) → [page file in public/pages, clean address]
  const INFO = {
    about: ['about.html', '/about'],
    contact: ['contact.html', '/contact'],
    shipping: ['shipping.html', '/shipping-delivery'],
    returns: ['returns.html', '/returns-refunds'],
    privacy: ['privacy-policy.html', '/privacy-policy'],
    terms: ['terms-conditions.html', '/terms-and-conditions'],
  };
  const INFO_BY_URL = {}; const INFO_BY_FILE = {};
  Object.entries(INFO).forEach(([slug, [file, url]]) => { INFO_BY_URL[url] = slug; INFO_BY_FILE[file] = slug; });
  const ACCOUNT = ['account', 'login', 'register', 'forgot-password', 'reset-password'];
  const dec = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const enc = encodeURIComponent;

  // Any address (clean, short or old) → { file: page file under public/, params: URLSearchParams, hash } or null
  function parse(address) {
    const u = new URL(address, 'https://zeekaboo.com');
    const p = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : u.pathname;
    const q = new URLSearchParams(u.search);
    const out = (file, extra) => { Object.entries(extra || {}).forEach(([k, v]) => q.set(k, v)); return { file, params: q, hash: u.hash }; };
    let m;
    if (p === '/' || p === '/index.html') return out('index.html');
    if (p === '/shop' || p === '/search' || p === '/pages/shop.html') return out('pages/shop.html');
    if ((m = p.match(/^\/(?:category|c)\/([^/]+)$/))) return out('pages/category.html', { c: dec(m[1]) });
    if (p === '/pages/category.html') return q.get('c') ? out('pages/category.html') : null;
    if ((m = p.match(/^\/(?:product|p)\/([^/]+)$/))) return out('pages/product-details.html', { p: dec(m[1]) });
    if (p === '/pages/product-details.html') return q.get('p') ? out('pages/product-details.html') : null;
    if ((m = p.match(/^\/brand\/([^/]+)$/))) return out('pages/brand.html', { b: dec(m[1]) });
    if (p === '/wishlist') return out('pages/wishlist.html');
    if (p === '/checkout' || p === '/pages/checkout.html') return out('pages/checkout.html');
    if ((m = p.match(/^\/order\/([^/]+)$/))) return out('pages/order.html', { no: dec(m[1]) });
    if (p === '/pages/order.html') return q.get('no') ? out('pages/order.html') : null;
    if (p === '/track-order' || p === '/track' || p === '/pages/order-tracking.html') return out('pages/order-tracking.html');
    if (INFO_BY_URL[p]) return out('pages/' + INFO[INFO_BY_URL[p]][0]);
    if ((m = p.match(/^\/page\/([^/]+)$/))) {
      const slug = dec(m[1]);
      return INFO[slug] ? out('pages/' + INFO[slug][0]) : out('pages/page.html', { slug });
    }
    if ((m = p.match(/^\/pages\/([a-z0-9-]+)\.html$/))) {
      if (INFO_BY_FILE[m[1] + '.html']) return out(`pages/${m[1]}.html`);
      if (m[1] === 'page') return q.get('slug') ? out('pages/page.html') : null;
      if (ACCOUNT.includes(m[1])) return out(`pages/${m[1]}.html`);
      return null;
    }
    if (ACCOUNT.includes(p.slice(1))) return out(`pages/${p.slice(1)}.html`);
    return null;
  }

  // Page file + its settings → the clean address (with any other settings kept, e.g. ?sort=new)
  function clean(file, params) {
    const q = new URLSearchParams(params || '');
    const take = (k) => { const v = q.get(k) || ''; q.delete(k); return enc(v); };
    let path;
    if (file === 'index.html') path = '/';
    else if (file === 'pages/shop.html') path = '/shop';
    else if (file === 'pages/category.html') path = '/category/' + take('c');
    else if (file === 'pages/product-details.html') path = '/product/' + take('p');
    else if (file === 'pages/brand.html') path = '/brand/' + take('b');
    else if (file === 'pages/wishlist.html') path = '/wishlist';
    else if (file === 'pages/checkout.html') path = '/checkout';
    else if (file === 'pages/order.html') path = '/order/' + take('no');
    else if (file === 'pages/order-tracking.html') path = '/track-order';
    else if (file === 'pages/page.html') path = '/page/' + take('slug');
    else {
      const name = file.replace(/^pages\//, '');
      if (INFO_BY_FILE[name]) path = INFO[INFO_BY_FILE[name]][1];
      else if (ACCOUNT.includes(name.replace(/\.html$/, ''))) path = '/' + name.replace(/\.html$/, '');
      else return null;
    }
    const s = q.toString();
    return path + (s ? '?' + s : '');
  }

  // Any store address → its clean address (null if it is not a store page)
  function canonical(address) { const r = parse(address); return r ? clean(r.file, r.params) + (r.hash || '') : null; }

  // Helpers for building links
  const url = {
    product: (slug) => '/product/' + enc(slug),
    category: (slug) => '/category/' + enc(slug),
    brand: (slug) => '/brand/' + enc(slug),
    page: (slug) => (INFO[slug] ? INFO[slug][1] : '/page/' + enc(slug)),
    order: (no, token) => '/order/' + enc(no) + (token ? '?t=' + enc(token) : ''),
  };
  // every clean address the Worker must answer (wrangler.jsonc → run_worker_first)
  const workerPaths = ['/shop', '/search', '/category/*', '/c/*', '/product/*', '/p/*', '/brand/*', '/wishlist', '/checkout', '/order/*', '/track-order', '/track', '/page/*']
    .concat(Object.values(INFO).map((x) => x[1])).concat(ACCOUNT.map((a) => '/' + a));

  return { parse, clean, canonical, url, INFO, workerPaths };
});
