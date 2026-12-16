/* Zeekaboo store – home page. It draws the sections listed in assets/js/site-config.js → homeSections, in that order.
   Each section is its own file in assets/js/store/sections/home/:
     hero.js · trust.js · shop-by-age.js · shop-by-category.js · top-picks.js · special-offers.js · new-arrivals.js ·
     category-rows.js · promos.js (promo banners) · best-sellers.js · more-rows.js (trending, popular by age, recently
     added, brand section) · stats.js · reviews.js · videos.js · visit-store.js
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
    // The product rows avoid repeating a toy: Top picks → Best sellers → New arrivals → Trending → Special offers →
    // Recently added each show toys not already shown above. Browsing rows (category rows and "Popular by age" tabs)
    // show the category's / age group's own toys, preferring ones not shown above.
    // If the toy lists cannot be loaded (server or database problem), the home page is still shown – slider, age
    // cards, reviews, store details – with a short note instead of the toy rows, rather than a full error page.
    let home; let homeErr = null;
    try { home = await api('/home'); } catch (e) {
      console.error('Home page toys could not be loaded:', e);
      homeErr = e;
      home = { featured: [], offers: [], fresh: [], best: [], trending: [], recent: [], all: [], allCount: 0, ages: {}, categories: {}, promo: {} };
    }
    const shown = new Set();
    // toys not shown yet; with more than 4, a multiple of 4 so the grid has no half-empty line
    const take = (list, max = 8) => {
      let items = (list || []).filter((p) => !shown.has(p.id)).slice(0, max);
      if (items.length > 4) items = items.slice(0, items.length - (items.length % 4));
      items.forEach((p) => shown.add(p.id));
      return { items };
    };
    // a browsing row: unseen toys first, then the others (nothing marked as shown)
    const browse = (list, max = 8) => { const l = list || []; return l.filter((p) => !shown.has(p.id)).concat(l.filter((p) => shown.has(p.id))).slice(0, max); };
    const featured = { items: [] }; // "Top picks" is no longer on the home page
    const best = take(home.best);
    const fresh = take(home.fresh);
    // rows based on real shop activity: if every toy in them is already shown above, they are shown anyway
    // (better than hiding real trending toys or real offers)
    const signal = (list) => { const t = take(list); return t.items.length ? t : { items: browse(list, 4) }; };
    const trending = signal(home.trending);
    const catRows = []; /* category rows are no longer on the home page */ void (window.ZK_SITE.homeCategoryRows || []).map((slug) => {
      const c = CATS.find((x) => x.slug === slug);
      return c && home.categories[slug] ? { cat: c, items: browse(home.categories[slug]) } : null;
    }).filter((r) => r && r.items.length);
    const offers = { items: [] }; // the "Special offers" row is no longer on the home page (offers stay in the slider and banner)
    const allToys = { items: browse(home.all || [], 8), total: home.allCount || 0 };
    const recent = take(home.recent);
    const ages = Object.entries(home.ages || {}).map(([age, list]) => ({ age, items: browse(list) })).filter((a) => a.items.length);
    const d = { S, CATS, BOOT, slides, featured, offers, fresh, best, trending, recent, ages, catRows, allToys, home, card };
    const names = window.ZK_SITE.homeSections.filter((n) => Z.homeSections[n]);
    const note = homeErr ? `<section class="band home-note" role="status"><div class="wrap"><div class="msg warn" style="display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between">
      <span>Our toy lists could not be loaded just now. Please try again in a moment${homeErr.ref ? ` (error reference: ${Z.esc(homeErr.ref)})` : ''}.</span>
      <span style="display:flex;gap:10px"><button class="btn pink sm" type="button" id="homeRetry">Try again</button><a class="btn ghost sm" href="/shop">See all toys</a></span></div></div></section>` : '';
    Z.app.innerHTML = '\n    ' + names.map((n, i) => (i === 1 ? note : '') + Z.homeSections[n](d)).join('\n    ');
    if (homeErr) document.getElementById('homeRetry').addEventListener('click', () => location.reload());
    names.forEach((n) => { if (Z.homeSections[n].after) Z.homeSections[n].after(d); });
  }

  Z.home = home;
})(window.ZKS);
