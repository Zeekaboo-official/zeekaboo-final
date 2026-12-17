/* Zeekaboo admin panel – login screen, side menu, choosing which section to show, and start-up. Load this last. */
(function (K) {
  'use strict';
  const { root, $, $$, esc, A, H, api, main, top, bindMenu } = K;
  void top;

  // ---------- login ----------
  function login(msg) {
    root.innerHTML = `<div class="login"><form id="lf"><img src="${A.logo}" alt="Zeekaboo"><h1 style="text-align:center;margin-bottom:12px">Admin login</h1>
      ${msg ? `<div class="msg err">${esc(msg)}</div>` : ''}<div id="lerr"></div>
      <div class="f"><label for="le">Email</label><input id="le" type="email" autocomplete="username" required maxlength="160"></div>
      <div class="f"><label for="lp">Password</label><input id="lp" type="password" autocomplete="current-password" required></div>
      <button class="btn pink" type="submit" style="min-height:46px">Log in</button></form></div>`;
    $('#le').focus();
    $('#lf').addEventListener('submit', async (e) => {
      e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
      try { const r = await api('/login', { method: 'POST', body: { email: $('#le').value, password: $('#lp').value } }); K.me = r.admin; if (document.body.dataset.page === 'login') location.href = 'dashboard.html'; else route(); } catch (err) { $('#lerr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; b.disabled = false; }
    });
  }

  // ---------- shell ----------
  // Menu: [section, label, icon, owner only?]
  const NAV = [['dashboard', 'Dashboard', '📊'], ['orders', 'Orders', '🧾'], ['products', 'Products', '🧸'], ['inventory', 'Inventory', '📦'], ['categories', 'Categories', '🗂️'], ['brands', 'Brands', '🏷️'],
    ['customers', 'Customers', '👥'], ['coupons', 'Discount codes', '🏷️'], ['pages', 'Pages', '📄'], ['settings', 'Settings', '⚙️', true], ['users', 'Admin users', '🔑', true], ['account', 'My account', '👤']];
  function shell() {
    if ($('.shell')) return;
    root.innerHTML = `<div class="shell"><aside class="side" id="side"><a class="brand" href="#/dashboard"><img src="${A.mark}" alt="">Zeekaboo</a>
      <nav>${NAV.filter((x) => !x[3] || K.me.role === 'owner').map(([k, l, i]) => `<a href="#/${k}" data-k="${k}"><span aria-hidden="true">${i}</span>${l}${k === 'orders' ? '<span class="n" id="newCount" hidden></span>' : ''}</a>`).join('')}</nav>
      <div class="foot"><a href="/" target="_blank" rel="noopener">View store ↗</a><span>${esc(K.me.email)}${K.me.role === 'owner' ? '' : ' · staff'}</span><button class="btn ghost sm" type="button" id="logout">Log out</button></div></aside>
      <main class="main" id="main"></main></div>`;
    $('#logout').addEventListener('click', async () => { await api('/logout', { method: 'POST' }).catch(() => {}); K.me = null; login(); });
    $('#side').addEventListener('click', (e) => { if (e.target.closest('a')) $('#side').classList.remove('on'); });
  }

  async function route() {
    if (!K.me) { try { const r = await api('/me'); K.me = r.admin; K.storeName = r.storeName; } catch (e) { return; } }
    shell();
    // FIX: the original split the address without removing '?filters' first, so filtered lists and page 2+ showed the dashboard instead
    const [, sec = 'dashboard', id, sub] = (H.get() || '#/dashboard').split('?')[0].split('/');
    $$('.side nav a').forEach((a) => (a.dataset.k === sec ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    main().innerHTML = '<p class="muted">Loading…</p>';
    window.scrollTo(0, 0);
    try {
      if (sec === 'orders') await (id ? K.views.orderDetail(id) : K.views.orders());
      else if (sec === 'products') await (id === 'import' ? K.views.productImport() : id ? K.views.productForm(id === 'new' ? null : id) : K.views.products());
      else if (sec === 'categories') await K.views.categories(id);
      else if (sec === 'brands') await K.views.brands(id);
      else if (sec === 'coupons') await K.views.coupons(id);
      else if (sec === 'pages') await K.views.pages(id ? decodeURIComponent(id) : null);
      else if (sec === 'inventory') await K.views.inventory();
      else if (sec === 'customers') await (id ? K.views.customerDetail(id) : K.views.customers());
      else if (sec === 'users') await K.views.users();
      else if (sec === 'settings') await K.views.settings();
      else if (sec === 'account') K.views.account();
      else await K.views.dashboard();
      void sub;
    } catch (e) { main().innerHTML = `<div class="msg err">${esc(e.message)}</div>`; }
    bindMenu();
  }
  H.onChange(route);

  document.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a,button,input,select,label')) H.set(tr.dataset.href); });

  // refresh the "new orders" count every minute
  async function newCount() { if (!K.me || document.hidden) return; try { const d = await api('/dashboard'); const n = d.byStatus.pending || 0; const nc = $('#newCount'); if (nc) { nc.textContent = n; nc.hidden = !n; } } catch (e) { /* ignore */ } }
  setInterval(newCount, 60000);

  // Each admin page is its own file, so the count is also filled in when a page opens (the dashboard fills it itself)
  (async () => { try { const r = await api('/me'); K.me = r.admin; K.storeName = r.storeName; } catch (e) { return; } if (document.body.dataset.page === 'login') { location.replace('dashboard.html'); return; } await route(); if (!['dashboard', 'login'].includes(document.body.dataset.page)) newCount(); })();

  Object.assign(K, { login, shell, route });
})(window.ZKA);
