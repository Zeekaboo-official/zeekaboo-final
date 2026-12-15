/* Home page section: "Shop by age" – the four age cards. Ages and labels: AGES in assets/js/store/core.js.
   Style: assets/css/store/premium.css (.ages2, .age2) */
(function (Z) {
  'use strict';
  const { AGES } = Z;
  Z.homeSections = Z.homeSections || {};
  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  // Each card: age range, name of the age group, a toy photo for that age (when the shop has one), and the button.
  Z.homeSections.shopByAge = function (d) {
    const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    const pic = (id) => { const p = ((d && d.home && d.home.ages && d.home.ages[id]) || []).find((x) => x.images && x.images[0]); return p ? `<img src="${Z.esc(p.images[0].small)}" alt="" loading="lazy" decoding="async">` : ''; };
    return `<section class="band shop-age" aria-labelledby="ageH"><div class="wrap">
      <div class="sechead"><div><span class="kicker">Shop by age</span><h2 id="ageH">Find the right toy for every age</h2><p>Choose your child's age to see toys made for that stage.</p></div><a class="btn ghost" href="/shop">All toys</a></div>
      <div class="ages2">${AGES.map((a) => `<a class="age2 t-${a.c}" href="/shop?age=${encodeURIComponent(a.id)}">
        <span class="a2-pic">${pic(a.id) || `<span class="a2-n">${a.id}</span>`}</span>
        <span class="a2-txt"><b>${a.label}</b><small>${a.id === '9+' ? '9 years and up' : a.id.replace('-', ' to ') + ' years'}</small><span class="a2-go">Shop now ${ARROW}</span></span></a>`).join('')}</div></div></section>`;
  };
})(window.ZKS);
