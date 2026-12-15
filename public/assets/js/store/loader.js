/* Zeekaboo loading screen.
   • Every page: the Zeekaboo logo on a clean screen with a small progress line – but only if the page needs more than
     ~0.3 s to start, so fast pages never flash it. A thin pink bar also runs along the top while the page starts.
   Both disappear the moment the page's header and layout are drawn (the products then appear in place), so the
   loader never waits longer than the page itself. Also used while an order is being placed (Z.loader.show / hide).
   Style: assets/css/store/premium.css (#zk-loader, #zk-bar) */
(function () {
  'use strict';
  const Z = (window.ZKS = window.ZKS || {});
  const root = document.body.getAttribute('data-root') || '';

  const el = document.createElement('div');
  el.id = 'zk-loader';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="zk-in"><img class="lg" src="${root}assets/images/logo.svg" alt="Zeekaboo" width="240" height="63" fetchpriority="high" decoding="sync"><div class="bar"></div><p></p><span class="sr">Loading…</span></div>`;
  const bar = document.createElement('div');
  bar.id = 'zk-bar';
  document.body.prepend(el, bar);
  el.classList.add('boot', 'on'); bar.classList.add('on');

  let failsafe = setTimeout(hide, 8000); // never keep the page covered for long, even if something failed
  function hide() { clearTimeout(failsafe); el.classList.remove('on', 'boot', 'veil'); bar.classList.remove('on'); bar.classList.add('done'); }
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
