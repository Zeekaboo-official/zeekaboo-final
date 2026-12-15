/* Zeekaboo loading screen.
   • First page of a visit: the Zeekaboo logo on a clean screen – but only if the page needs more than ~0.3 s to start
     (fast loads never flash it).
   • Every later page in the same visit: no full screen, just a thin pink bar at the top while the page starts.
   Both disappear the moment the page's header and layout are drawn (the products then appear in place), so the
   loader never waits longer than the page itself. Also used while an order is being placed (Z.loader.show / hide).
   Style: assets/css/store/premium.css (#zk-loader, #zk-bar) */
(function () {
  'use strict';
  const Z = (window.ZKS = window.ZKS || {});
  const root = document.body.getAttribute('data-root') || '';
  let first = true;
  try { first = !sessionStorage.getItem('zk-seen'); sessionStorage.setItem('zk-seen', '1'); } catch (e) { /* private mode */ }

  const el = document.createElement('div');
  el.id = 'zk-loader';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="zk-in"><img class="lg" src="${root}assets/images/logo.svg" alt="Zeekaboo" width="220" height="58"><div class="bar"></div><p></p><span class="sr">Loading…</span></div>`;
  const bar = document.createElement('div');
  bar.id = 'zk-bar';
  document.body.prepend(el, bar);
  if (first) el.classList.add('boot', 'on'); else bar.classList.add('on');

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
