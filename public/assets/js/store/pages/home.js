/* Zeekaboo store – home page. It draws the sections listed in assets/js/site-config.js → homeSections, in that order.
   Each section is its own file in assets/js/store/sections/home/:
     hero.js · trust.js · shop-by-age.js · shop-by-category.js · top-picks.js · new-arrivals.js · visit-store.js
   To add a section: create a file there that sets Z.homeSections.mySection = (d) => `<section>…</section>`,
   add it to index.html (see README → "Home page sections") and add 'mySection' to homeSections. */
(function (Z) {
  'use strict';
  const { api } = Z;

  async function home() {
    const S = Z.S; const CATS = Z.CATS; const BOOT = Z.BOOT; const card = Z.card;
    Z.setTitle('');
    const slides = S.slides && S.slides.length ? S.slides : [];
    // Top picks: the products marked "Top pick" come first; the row is topped up to 8 so the grid has no half-empty row
    const [featured, fresh] = await Promise.all([api('/products?sort=featured&limit=8'), api('/products?sort=new&limit=8')]);
    if (!featured.items.some((p) => p.featured)) featured.items = [];
    const d = { S, CATS, BOOT, slides, featured, fresh, card };
    const names = window.ZK_SITE.homeSections.filter((n) => Z.homeSections[n]);
    Z.app.innerHTML = '\n    ' + names.map((n) => Z.homeSections[n](d)).join('\n    ');
    names.forEach((n) => { if (Z.homeSections[n].after) Z.homeSections[n].after(d); });
  }

  Z.home = home;
})(window.ZKS);
