/* Zeekaboo loading screen – the ONE loading indicator of the shop.
   • Every page: the official Zeekaboo logo (from brand.js, drawn inline, so it is always there – it no longer waits
     for a separate picture download, which is why it sometimes did not appear) on a white screen with a small
     progress line – but only if the page needs more than ~0.3 s, so fast pages never flash it.
   • It stays until the page content (toys, product, form…) is drawn, then fades out – no second "Loading…" text
     appears after it (removed from site.js / navigation.js). Created once per page, so it can never appear twice.
   • Safety: it never stays longer than 8 s, and the back / forward button never shows it again.
   Also used while an order is being placed (Z.loader.show / hide).
   Style: assets/css/store/premium.css (#zk-loader) */
(function () {
  'use strict';
  const Z = (window.ZKS = window.ZKS || {});
  const root = document.body.getAttribute('data-root') || '';

  if (document.getElementById('zk-loader')) return; // already on the page: never a second loader
  const el = document.createElement('div');
  el.id = 'zk-loader';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="zk-in"><span class="lg">${window.ZK_LOGO_SVG || `<img src="${root}assets/images/logo.svg" alt="Zeekaboo" width="240" height="63">`}</span><div class="bar"></div><p></p><span class="sr">Loading…</span></div>`;
  document.body.prepend(el);
  el.classList.add('boot', 'on');

  let failsafe = setTimeout(hide, 8000); // never keep the page covered for long, even if something failed
  function hide() { clearTimeout(failsafe); el.classList.remove('on', 'boot', 'veil'); }
  function show(text) {
    clearTimeout(failsafe);
    el.querySelector('p').textContent = text || '';
    el.classList.remove('boot');
    el.classList.add('on', 'veil');
    failsafe = setTimeout(hide, 20000);
  }
  window.addEventListener('pageshow', (e) => { if (e.persisted) hide(); }); // back / forward button
  Z.loader = { show, hide };
})();
