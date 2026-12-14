/* Zeekaboo – page addresses.
   Inside the scripts, store pages are written as short addresses (for example "/shop", "/c/soft-toys", "/p/teddy").
   This file turns them into the real page files, so every link opens the right HTML page.
   To rename a page file, change it here. */
(function () {
  'use strict';
  const root = document.body.dataset.root || '';

  // Information pages that have their own file in pages/
  const TEXT_FILES = { shipping: 'shipping.html', returns: 'returns.html', privacy: 'privacy-policy.html', terms: 'terms-conditions.html', contact: 'contact.html', about: 'about.html' };

  // Customer account pages
  const ACCOUNT = { '/account': 'account.html', '/login': 'login.html', '/register': 'register.html', '/forgot-password': 'forgot-password.html', '/reset-password': 'reset-password.html' };

  // "/p/teddy?x=1"  →  "pages/product-details.html?p=teddy&x=1"   (null if it is not a store page)
  function toFile(address) {
    const u = new URL(address, 'https://zeekaboo.com');
    const path = u.pathname; let q = new URLSearchParams(u.search); let m; let file;
    const withKey = (k, v) => new URLSearchParams([[k, v], ...q]);
    if (path === '/') file = 'index.html';
    else if (path === '/shop' || path === '/search') file = 'pages/shop.html';
    else if ((m = path.match(/^\/c\/([^/]+)$/))) { file = 'pages/category.html'; q = withKey('c', decodeURIComponent(m[1])); }
    else if ((m = path.match(/^\/p\/([^/]+)$/))) { file = 'pages/product-details.html'; q = withKey('p', decodeURIComponent(m[1])); }
    else if (path === '/checkout') file = 'pages/checkout.html';
    else if ((m = path.match(/^\/order\/([^/]+)$/))) { file = 'pages/order.html'; q = withKey('no', decodeURIComponent(m[1])); }
    else if (path === '/track') file = 'pages/order-tracking.html';
    else if ((m = path.match(/^\/page\/([^/]+)$/))) {
      const slug = decodeURIComponent(m[1]);
      if (TEXT_FILES[slug]) file = 'pages/' + TEXT_FILES[slug];
      else { file = 'pages/page.html'; q = withKey('slug', slug); }
    } else if (ACCOUNT[path]) file = 'pages/' + ACCOUNT[path];
    else return null;
    const qs = q.toString();
    return root + file + (qs ? '?' + qs : '') + u.hash;
  }

  // Rewrites every link like href="/shop" inside an element into its real page file
  function fixLinks(el) {
    if (!el || el.nodeType !== 1) return;
    const list = el.matches('a[href^="/"]') ? [el] : [];
    list.push(...el.querySelectorAll('a[href^="/"]'));
    list.forEach((a) => { const f = toFile(a.getAttribute('href')); if (f) a.setAttribute('href', f); });
  }
  // Keep links correct as the scripts draw new content
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(fixLinks))).observe(document.documentElement, { childList: true, subtree: true });

  window.ZK_LINKS = { root, toFile, fixLinks };
})();
