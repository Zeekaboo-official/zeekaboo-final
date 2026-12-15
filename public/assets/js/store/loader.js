/* Zeekaboo loading screen: the Zeekaboo logo on a clean white screen.
   Loaded first on every store page (before the shop data), so it covers the page while the shop is starting.
   It only becomes visible if loading takes longer than about a third of a second (fast loads never flash it),
   and it is removed as soon as the page is drawn. Also used while an order is being placed (Z.loader.show / hide).
   Style: assets/css/store/premium.css (#zk-loader) */
(function () {
  'use strict';
  const Z = (window.ZKS = window.ZKS || {});
  const root = document.body.getAttribute('data-root') || '';
  const el = document.createElement('div');
  el.id = 'zk-loader';
  el.className = 'boot on';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div><div class="lg"><img src="${root}assets/images/logo.svg" alt="Zeekaboo" width="220" height="80"></div><div class="bar"></div><p></p><span class="sr">Loading…</span></div>`;
  document.body.prepend(el);
  let failsafe = setTimeout(() => hide(), 15000); // never keep the page covered for long

  function hide() { clearTimeout(failsafe); el.classList.remove('on', 'boot', 'veil'); }
  function show(text) {
    clearTimeout(failsafe);
    el.querySelector('p').textContent = text || '';
    el.classList.remove('boot');
    el.classList.add('on', 'veil');
    failsafe = setTimeout(() => hide(), 20000);
  }
  // pages restored from the browser's back/forward cache: make sure the screen is not left on
  window.addEventListener('pageshow', (e) => { if (e.persisted) hide(); });
  Z.loader = { show, hide };
})();
