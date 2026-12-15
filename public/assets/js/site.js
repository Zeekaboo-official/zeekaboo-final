/* Zeekaboo – start-up for every store page.
   Reads which page this is (from <body data-page="...">), sets up page addresses,
   and prepares the empty areas the store scripts draw into.
   The store data (settings, categories, banners) comes from the server: <script src="/api/boot.js"> sets window.ZK_BOOT. */
(function () {
  'use strict';
  const body = document.body;
  const page = body.dataset.page;
  const { toFile } = window.ZK_LINKS;
  const params = window.ZK_LINKS.params; // from the clean address, e.g. /product/teddy → p=teddy (addresses.js)

  // The short address of this page, as the store scripts expect it
  function path() {
    switch (page) {
      case 'home': return '/';
      case 'shop': return params.get('q') ? '/search' : '/shop';
      case 'category': return '/c/' + encodeURIComponent(params.get('c') || '');
      case 'product': return '/p/' + encodeURIComponent(params.get('p') || '');
      case 'checkout': return '/checkout';
      case 'order': return '/order/' + encodeURIComponent(params.get('no') || '');
      case 'track': return '/track';
      case 'text': return '/page/' + encodeURIComponent(body.dataset.slug || params.get('slug') || '');
      case 'account': case 'login': case 'register': case 'forgot-password': case 'reset-password': return '/' + page;
      default: return '/not-found';
    }
  }
  // The page's own settings (filters, order link…) without the keys used to pick the page
  const OWN_KEY = { category: 'c', product: 'p', order: 'no', text: 'slug' };
  function search() {
    const q = new URLSearchParams(params); if (OWN_KEY[page]) q.delete(OWN_KEY[page]);
    const s = q.toString(); return s ? '?' + s : '';
  }
  const navigate = (address, replace) => {
    const f = toFile(address) || address; // addresses that are not store pages (e.g. /pay/…) go to the server as they are
    if (replace) location.replace(f); else location.href = f;
  };

  window.ZK_ROUTER = {
    path, search, host: () => location.host,
    href: () => location.href,
    navigate,
    push: (u) => navigate(u, false),
    replace: (u) => { const f = toFile(u); if (f) history.replaceState(null, '', f); },
    onChange: () => {},
    external: (u) => { location.href = u; }, // online payment: the server sends the customer on to PayFast
  };

  // Empty areas for the header, page content and footer, plus the store data
  if (!window.ZK_BOOT) {
    if (window.ZKS && window.ZKS.loader) window.ZKS.loader.hide();
    body.insertAdjacentHTML('afterbegin', '<main style="padding:40px;text-align:center;font-family:sans-serif"><h1>Sorry, the shop could not load.</h1><p>Please refresh the page in a moment.</p></main>');
    throw new Error('Store data (/api/boot.js) did not load');
  }
  body.insertAdjacentHTML('afterbegin', '<a class="skip" href="#app">Skip to content</a><div id="logo-src" hidden>' + window.ZK_LOGO_SVG + '</div><div id="chrome"></div><main id="app" tabindex="-1"><div class="loading">Loading…</div></main><div id="foot"></div>');
  const b = document.createElement('script'); b.type = 'application/json'; b.id = 'boot'; b.textContent = JSON.stringify(window.ZK_BOOT); body.appendChild(b);
})();
