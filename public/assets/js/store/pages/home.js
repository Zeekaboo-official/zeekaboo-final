/* Zeekaboo store – home page. It draws the sections listed in assets/js/site-config.js → homeSections, in that order.
   Each section is its own file in assets/js/store/sections/home/:
     hero.js · trust.js · shop-by-age.js · shop-by-category.js · top-picks.js · special-offers.js · new-arrivals.js ·
     category-rows.js · promos.js (promo banners) · best-sellers.js · stats.js · reviews.js · videos.js · visit-store.js
   To add a section: create a file there that sets Z.homeSections.mySection = (d) => `<section>…</section>`,
   add it to index.html (see README → "Home page sections") and add 'mySection' to homeSections. */
(function (Z) {
  'use strict';
  const { api } = Z;

  async function home() {
    const S = Z.S; const CATS = Z.CATS; const BOOT = Z.BOOT; const card = Z.card;
    Z.setTitle('');
    const slides = S.slides && S.slides.length ? S.slides : [];
    // Everything for the home page comes in one request (GET /api/home, cached on the server).
    // A toy appears in only one row on the home page (no repeats):
    //   Top picks → Special offers → New arrivals → category rows → Best sellers
    const home = await api('/home');
    const featured = { items: home.featured }; const offers = { items: home.offers }; const fresh = { items: home.fresh }; const best = { items: home.best };
    const shown = new Set();
    // keep toys not shown yet; 4 per row, so a row is never half empty (fewer than 4 are shown as they are)
    const take = (list, max = 8) => {
      let items = list.filter((p) => !shown.has(p.id)).slice(0, max);
      if (items.length > 4) items = items.slice(0, items.length - (items.length % 4));
      items.forEach((p) => shown.add(p.id));
      return { items };
    };
    const full = (list, max = 8) => (list.filter((p) => !shown.has(p.id)).length >= 4 ? take(list, max).items : []);
    featured.items = take(featured.items).items;
    // Special offers / Best sellers / category rows are only shown as a full row (4+ toys), so no half-empty rows
    offers.items = full(offers.items);
    fresh.items = take(fresh.items).items;
    // one row of 4 per category (site-config.js → homeCategoryRows)
    const catRows = (window.ZK_SITE.homeCategoryRows || []).map((slug) => {
      const c = CATS.find((x) => x.slug === slug);
      return c && home.categories[slug] ? { cat: c, items: full(home.categories[slug], 4) } : null;
    }).filter((r) => r && r.items.length);
    best.items = full(best.items);
    const d = { S, CATS, BOOT, slides, featured, offers, fresh, best, catRows, home, card };
    const names = window.ZK_SITE.homeSections.filter((n) => Z.homeSections[n]);
    Z.app.innerHTML = '\n    ' + names.map((n) => Z.homeSections[n](d)).join('\n    ');
    names.forEach((n) => { if (Z.homeSections[n].after) Z.homeSections[n].after(d); });
  }

  Z.home = home;
})(window.ZKS);
