/* Zeekaboo store – shared core: settings, helpers, icons, decorations and the data API.
   Every store page loads this first. All store scripts share the window.ZKS object. */
(function () {
  'use strict';
  const Z = (window.ZKS = window.ZKS || {});

  // Router (page addresses). site.js sets this up for the multi-page website.
  Z.R = window.ZK_ROUTER || {
    path: () => location.pathname, search: () => location.search, href: () => location.href, host: () => location.host,
    push: (u) => history.pushState({}, '', u), replace: (u) => history.replaceState({}, '', u),
    external: (u) => { location.href = u; }, onChange: (fn) => window.addEventListener('popstate', fn),
  };
  Z.BOOT = JSON.parse(document.getElementById('boot').textContent);
  Z.S = Z.BOOT.settings;
  Z.CATS = Z.BOOT.categories;
  Object.assign(Z, window.ZK); // C, TINT, art, onC (from art.js)
  Z.LOGO = document.getElementById('logo-src').innerHTML;
  Z.ROOT = document.body.dataset.root || ''; // '' on the home page, '../' on the other pages (for picture paths)
  Z.state = { mascot: '', firstRender: true };

  // Mascot drawing (empty cart, banners, order page)
  fetch((document.body.dataset.root || '') + 'assets/images/mark.svg').then((r) => r.text()).then((t) => { Z.state.mascot = t; document.querySelectorAll('[data-mascot]').forEach((el) => { el.innerHTML = t; }); }).catch(() => {});

  const S = Z.S;
  Z.$ = (s, el = document) => el.querySelector(s);
  Z.$$ = (s, el = document) => [...el.querySelectorAll(s)];
  Z.esc = (v) => String(v ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  Z.rs = (n) => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-US');
  Z.ageText = (a) => (a || []).map((x) => (x === '9+' ? '9+ yrs' : x + ' yrs')).join(', ');
  Z.waLink = (text) => (S.whatsapp ? 'https://wa.me/' + S.whatsapp + '?text=' + encodeURIComponent(text) : '/page/contact');
  Z.mapsLink = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(S.mapsQuery || S.address);
  Z.AGES = [{ id: '0-2', label: 'Baby', c: 'pink' }, { id: '3-5', label: 'Toddler', c: 'gold' }, { id: '6-8', label: 'Kids', c: 'teal' }, { id: '9+', label: 'Big kids', c: 'lav' }];
  Z.METHOD = {
    cod: ['Cash on Delivery', 'Pay in cash when your order arrives.'],
    payfast: ['Debit / credit card or wallet (PayFast)', 'Pay online on PayFast’s secure page: Visa, Mastercard, UnionPay, JazzCash, Easypaisa, bank account.'],
    bank: ['Bank transfer', 'Send the amount to our bank account, JazzCash or Easypaisa, then share the transaction ID.'],
  };

  // Checkout payment choices (the server says which ones are switched on and ready: BOOT.paymentOptions).
  // Debit card, credit card and PayFast are all paid on PayFast's own secure page; the website never sees card numbers.
  Z.PAYOPT = {
    online: ['Online payment', 'Card, JazzCash, Easypaisa or bank account via PayFast'],
    cod: ['Cash on Delivery', 'Pay in cash when your order arrives.'],
    bank: ['Bank transfer', 'Send the amount to our bank account, then share the transaction ID.'],
  };


  // Floating shapes and blobs used as background decoration on coloured bands
  const STAR = '<path d="M30 4l7.6 15.6 17.2 2.5-12.4 12.1 2.9 17.1L30 43.2l-15.3 8.1 2.9-17.1L5.2 22.1l17.2-2.5z"';
  Z.STAR = STAR;
  Z.deco = (blob, cols) => `<div class="deco" aria-hidden="true" style="--blobc:${blob}"><i class="blob a"></i><i class="blob b"></i>
    <span class="sh p1"><svg viewBox="0 0 60 60">${STAR} fill="${cols[0]}" stroke="#2A1650" stroke-width="3.5" stroke-linejoin="round"/></svg></span>
    <span class="sh p2"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="19" fill="none" stroke="#2A1650" stroke-width="13"/><circle cx="30" cy="30" r="19" fill="none" stroke="${cols[1]}" stroke-width="8"/></svg></span>
    <span class="sh p3"><svg viewBox="0 0 80 40"><path d="M6 24c8-12 16-12 22 0s14 12 22 0 14-12 22 0" fill="none" stroke="#2A1650" stroke-width="12" stroke-linecap="round"/><path d="M6 24c8-12 16-12 22 0s14 12 22 0 14-12 22 0" fill="none" stroke="${cols[2]}" stroke-width="7" stroke-linecap="round"/></svg></span>
    <span class="sh p4"><svg viewBox="0 0 60 60"><path d="M24 8h12v16h16v12H36v16H24V36H8V24h16z" fill="${cols[3]}" stroke="#2A1650" stroke-width="3.5" stroke-linejoin="round"/></svg></span></div>`;

  // Icons used in the header, buttons and announcement bar
  Z.ICON = {
    pin: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2A1650" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    box: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/></svg>',
    bag: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14l-1.4 11.2a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>',
    wa: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" stroke-linecap="round"/></svg>',
    search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    user: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    menu: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2A1650" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg>',
    star: `<svg width="14" height="14" viewBox="0 0 60 60" aria-hidden="true">${STAR} fill="#fff"/></svg>`,
  };

  // Talks to the server API (/api/…). The X-Requested-With header is required by the server for every change (CSRF protection).
  // Talks to the shop's server (/api/…). Reading data (GET) is tried once more after a short pause when the network
  // drops or the server has a temporary problem (500, 502, 503, 504), so a single hiccup does not show an error page.
  // Sending data (orders, forms…) is never repeated automatically, so nothing is sent twice.
  // An error carries .status, .ref (error reference shown to the customer and found in the server log) and .fields.
  const RETRY = [500, 502, 503, 504];
  Z.api = async function api(path, opts = {}) {
    const json = opts.body && !(opts.body instanceof FormData);
    const isGet = !opts.method || opts.method === 'GET';
    const send = () => fetch('/api' + path, { ...opts, credentials: 'same-origin', headers: { 'X-Requested-With': 'zeekaboo', ...(json ? { 'Content-Type': 'application/json' } : {}) }, body: json ? JSON.stringify(opts.body) : opts.body });
    let res;
    try { res = await send(); } catch (e) {
      if (!isGet) { const err = new Error('No connection to the shop. Please check your internet and try again.'); err.status = 0; throw err; }
      await new Promise((r) => setTimeout(r, 800));
      try { res = await send(); } catch (e2) { const err = new Error('No connection to the shop. Please check your internet and try again.'); err.status = 0; throw err; }
    }
    if (isGet && RETRY.includes(res.status)) { await new Promise((r) => setTimeout(r, 800)); try { res = await send(); } catch (e) { /* keep the first answer */ } }
    let data = {};
    try { data = await res.json(); } catch (e) { /* not JSON (e.g. an error page from the network) */ }
    if (!res.ok) {
      const err = new Error(data.error || (res.status >= 500 ? 'Sorry, something went wrong on our side. Please try again in a moment.' : 'Something went wrong. Please try again.'));
      err.status = res.status; if (data.fields) err.fields = data.fields; if (data.ref) err.ref = data.ref;
      throw err;
    }
    return data;
  };

  // Small product picture: photo if there is one, otherwise the cartoon drawing
  Z.thumb = (x, cls = 'th') => `<div class="${cls}" style="background:${x.image ? '#fff' : Z.TINT[x.color] || Z.TINT.pink}">${x.image ? `<img src="${Z.esc(x.image)}" alt="" loading="lazy">` : Z.art(x.art, x.color)}</div>`;
})();
