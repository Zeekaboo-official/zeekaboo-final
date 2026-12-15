/* Zeekaboo loading screen.
   • Every page: the Zeekaboo logo on a clean screen with a small progress line – but only if the page needs more than
     ~0.3 s to start, so fast pages never flash it.
   (The thin pink line that used to run along the top was removed: it shared the class name "done" with the order
   confirmation box in checkout.css, which turned it into a thick pink bar over the header on every page change.)
   Both disappear the moment the page's header and layout are drawn (the products then appear in place), so the
   loader never waits longer than the page itself. Also used while an order is being placed (Z.loader.show / hide).
   Style: assets/css/store/premium.css (#zk-loader) */
(function () {
  'use strict';
  const Z = (window.ZKS = window.ZKS || {});
  const root = document.body.getAttribute('data-root') || '';

  const el = document.createElement('div');
  el.id = 'zk-loader';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="zk-in"><img class="lg" src="${root}assets/images/logo.svg" alt="Zeekaboo" width="240" height="63" fetchpriority="high" decoding="sync"><div class="bar"></div><p></p><span class="sr">Loading…</span></div>`;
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
