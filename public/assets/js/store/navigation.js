/* Zeekaboo store – navigation: moving between pages, page titles, highlighting the current category,
   and choosing which page content to draw. */
(function (Z) {
  'use strict';
  const { $, $$, esc } = Z;
  const app = $('#app');
  Z.app = app;

  // Go to another page. Addresses are written like "/shop" or "/p/teddy"; site.js turns them into real page files.
  function go(url, { replace = false } = {}) {
    if (Z.R.navigate) { Z.R.navigate(url, replace); return; }
    if (replace) Z.R.replace(url); else Z.R.push(url);
    render();
  }
  Z.R.onChange(render);

  function setTitle(t) { document.title = t ? `${t} | ${Z.S.storeName}` : (document.title.includes('|') && Z.state.firstRender ? document.title : `${Z.S.storeName} | ${Z.S.tagline}`); }

  // Highlights the current category in the menu
  function markNav() {
    const m = Z.R.path().match(/^\/c\/([^/]+)/);
    const cur = m ? m[1] : Z.R.path() === '/shop' && !Z.R.search() ? 'all' : '';
    $$('#catNav a').forEach((a) => { if (a.dataset.nav === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (Z.ui.showCurrentCategory) Z.ui.showCurrentCategory(); // scroll the menu so the current category is in view
    const q = $('#q'); if (q && Z.R.path() !== '/search') q.value = '';
  }

  // Draws the content for the current page
  async function render() {
    Z.closeCart();
    const path = decodeURIComponent(Z.R.path());
    const params = new URLSearchParams(Z.R.search());
    const routeData = Z.state.firstRender ? Z.BOOT.route || {} : {};
    markNav();
    if (!Z.state.firstRender) { window.scrollTo(0, 0); app.innerHTML = '<div class="loading">Loading…</div>'; }
    else if (!app.innerHTML.trim()) app.innerHTML = '<div class="loading">Loading…</div>'; // small in-page indicator while products load
    let m;
    try {
      if (routeData.notFound) notFound();
      else if (path === '/') await Z.home();
      else if (path === '/shop' || path === '/search') await Z.shop(params, null);
      else if ((m = path.match(/^\/c\/([^/]+)$/))) await Z.shop(params, m[1]);
      else if ((m = path.match(/^\/p\/([^/]+)$/))) await Z.product(m[1], routeData);
      else if (path === '/checkout') await Z.checkout();
      else if ((m = path.match(/^\/order\/([^/]+)$/))) await Z.orderPage(m[1], params);
      else if (path === '/track') Z.track();
      else if ((m = path.match(/^\/page\/([^/]+)$/))) await Z.textPage(m[1], routeData);
      else if (['/account', '/login', '/register', '/forgot-password', '/reset-password'].includes(path)) await Z.accountPage(path.slice(1), params);
      else notFound();
    } catch (e) {
      if (e.status === 404) notFound();
      else {
        // friendly message, a "Try again" button and the error reference (the same reference is in the server log)
        console.error('Page could not be loaded:', e);
        app.innerHTML = `<div class="wrap notfound" role="alert"><h1>This page could not be loaded</h1><p>${esc(e.message)}</p>
          <div class="ctas" style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><button class="btn pink" type="button" id="retryPage">Try again</button><a class="btn ghost" href="/">Back to home</a></div>
          ${e.ref ? `<p class="muted" style="margin-top:16px;font-size:13px">Error reference: ${esc(e.ref)}</p>` : ''}</div>`;
        const b = document.getElementById('retryPage'); if (b) b.addEventListener('click', () => location.reload());
      }
    }
    if (!Z.state.firstRender) app.focus({ preventScroll: true });
    Z.state.firstRender = false;
    if (Z.loader) Z.loader.hide(); // page drawn: remove the logo loading screen
  }

  function notFound() {
    setTitle('Page not found');
    app.innerHTML = `<div class="wrap notfound"><div class="m" data-mascot>${Z.state.mascot}</div><h1>Peekaboo… nothing here!</h1><p style="color:var(--soft)">We couldn't find that page. It may have moved.</p><div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><a class="btn pink" href="/shop">Shop all toys</a><a class="btn ghost" href="/">Home</a></div></div>`;
  }

  Object.assign(Z, { go, setTitle, markNav, render, notFound });
})(window.ZKS);
