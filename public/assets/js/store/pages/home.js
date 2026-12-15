/* Zeekaboo store – home page. It draws the sections listed in assets/js/site-config.js → homeSections, in that order.
   Each section is its own file in assets/js/store/sections/home/:
     hero.js · trust.js · shop-by-age.js · shop-by-category.js · top-picks.js · special-offers.js · new-arrivals.js ·
     best-sellers.js · stats.js · visit-store.js
   To add a section: create a file there that sets Z.homeSections.mySection = (d) => `<section>…</section>`,
   add it to index.html (see README → "Home page sections") and add 'mySection' to homeSections. */
(function (Z) {
  'use strict';
  const { api } = Z;

  async function home() {
    const S = Z.S; const CATS = Z.CATS; const BOOT = Z.BOOT; const card = Z.card;
    Z.setTitle('');
    const slides = S.slides && S.slides.length ? S.slides : [];
    // Product rows. A toy appears in only one row on the home page (no repeats):
    //   Top picks (marked "Top pick" in the admin) → Special offers (real lower price) → New arrivals → Best sellers (real sales)
    const [featured, offers, fresh, best] = await Promise.all([
      api('/products?type=featured&sort=featured&limit=8'),
      api('/products?type=sale&stock=in&sort=featured&limit=8'),
      api('/products?sort=new&limit=24'),
      BOOT.hasSales ? api('/products?type=best&sort=best&limit=8') : Promise.resolve({ items: [] }),
    ]);
    const shown = new Set();
    // keep toys not shown yet; 4 per row, so a row is never half empty (fewer than 4 are shown as they are)
    const take = (list, max = 8) => {
      let items = list.filter((p) => !shown.has(p.id)).slice(0, max);
      if (items.length > 4) items = items.slice(0, items.length - (items.length % 4));
      items.forEach((p) => shown.add(p.id));
      return { items };
    };
    featured.items = take(featured.items).items;
    // Special offers / Best sellers are only shown as a full row (4+ toys), so the page has no half-empty rows
    offers.items = offers.items.filter((p) => !shown.has(p.id)).length >= 4 ? take(offers.items).items : [];
    fresh.items = take(fresh.items).items;
    best.items = best.items.filter((p) => !shown.has(p.id)).length >= 4 ? take(best.items).items : [];
    const d = { S, CATS, BOOT, slides, featured, offers, fresh, best, card };
    const names = window.ZK_SITE.homeSections.filter((n) => Z.homeSections[n]);
    Z.app.innerHTML = '\n    ' + names.map((n) => Z.homeSections[n](d)).join('\n    ');
    names.forEach((n) => { if (Z.homeSections[n].after) Z.homeSections[n].after(d); });
  }

  Z.home = home;
})(window.ZKS);
