/* Zeekaboo – start-up for every admin page.
   Reads which admin section this is (from <body data-page="...">), and turns the panel's section
   addresses (like "#/orders/5") into real page files (like "order.html?id=5"). */
(function () {
  'use strict';
  const body = document.body;
  const page = body.dataset.page;
  const params = new URLSearchParams(location.search);
  const root = body.dataset.root || '../';
  body.classList.add('adm');

  window.ZK_ASSETS = { logo: root + 'assets/images/logo.svg', mark: root + 'assets/images/mark.svg' };

  // This page → the section address the admin scripts expect
  function get() {
    const qs = params.toString();
    const id = params.get('id'); const edit = params.get('edit');
    switch (page) {
      case 'orders': case 'products': case 'inventory': case 'customers': return '#/' + page + (qs ? '?' + qs : '');
      case 'order': return '#/orders/' + (id || '');
      case 'customer': return '#/customers/' + (id || '');
      case 'product-edit': return '#/products/' + (id || 'new');
      case 'categories': case 'brands': case 'coupons': return '#/' + page + (edit ? '/' + edit : '');
      case 'pages': return '#/pages' + (edit ? '/' + encodeURIComponent(edit) : '');
      case 'settings': case 'account': case 'users': return '#/' + page;
      default: return '#/dashboard'; // login page and dashboard
    }
  }
  // Section address → admin page file (in the admin folder)
  function toFile(h) {
    const [path, query = ''] = h.replace(/^#\//, '').split('?');
    const [sec = 'dashboard', id] = path.split('/');
    const q = query ? '?' + query : '';
    switch (sec) {
      case 'orders': return id ? 'order.html?id=' + encodeURIComponent(id) : 'orders.html' + q;
      case 'customers': return id ? 'customer.html?id=' + encodeURIComponent(id) : 'customers.html' + q;
      case 'products': return id ? 'product-edit.html' + (id === 'new' ? '' : '?id=' + encodeURIComponent(id)) : 'products.html' + q;
      case 'inventory': return 'inventory.html' + q;
      case 'categories': case 'brands': case 'coupons': return sec + '.html' + (id ? '?edit=' + encodeURIComponent(id) : '');
      case 'pages': return 'pages.html' + (id ? '?edit=' + encodeURIComponent(decodeURIComponent(id)) : '');
      case 'settings': case 'account': case 'users': return sec + '.html';
      default: return 'dashboard.html';
    }
  }
  window.ZK_HASH = { get, set: (h) => { location.href = toFile(h); }, onChange: () => {}, toFile };

  // Rewrite section links ("#/orders") into page files as the panel draws them
  function fix(el) {
    if (!el || el.nodeType !== 1) return;
    const list = el.matches('a[href^="#/"]') ? [el] : [];
    list.push(...el.querySelectorAll('a[href^="#/"]'));
    list.forEach((a) => a.setAttribute('href', toFile(a.getAttribute('href'))));
  }
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(fix))).observe(document.documentElement, { childList: true, subtree: true });

  body.insertAdjacentHTML('afterbegin', '<div id="root"><p class="boot">Loading…</p></div><div class="toast" id="toast" role="status"></div>');
})();
