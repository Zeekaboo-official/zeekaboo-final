/* Zeekaboo – links on store pages.
   Turns every link written in the scripts ("/p/teddy", "/c/soft-toys", "/page/about", "/shop"…) into the page's clean
   address ("/product/teddy", "/category/soft-toys", "/about", "/shop"). The address rules are in addresses.js. */
(function () {
  'use strict';
  const root = document.body.dataset.root || '';
  const A = window.ZK_ADDR;

  // a store address → its clean address (null if it is not a store page, e.g. /pay/… or /admin/)
  const toFile = (address) => A.canonical(address);

  // Rewrites every link like href="/c/soft-toys" inside an element into its clean address
  function fixLinks(el) {
    if (!el || el.nodeType !== 1) return;
    const list = el.matches('a[href^="/"]') ? [el] : [];
    list.push(...el.querySelectorAll('a[href^="/"]'));
    list.forEach((a) => { const h = a.getAttribute('href'); const f = toFile(h); if (f && f !== h) a.setAttribute('href', f); });
  }
  // Keep links correct as the scripts draw new content
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(fixLinks))).observe(document.documentElement, { childList: true, subtree: true });

  // this page's settings (product web name, category, filters…), read from the clean address
  const here = A.parse(location.pathname + location.search) || { params: new URLSearchParams(location.search) };
  window.ZK_LINKS = { root, toFile, fixLinks, params: here.params };
})();
