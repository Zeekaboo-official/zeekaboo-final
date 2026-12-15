/* Home page section: one row of 4 toys for each category in site-config.js → homeCategoryRows
   (STEM, Dolls, Cars & RC, Outdoor, Games, Soft toys…). A row only appears when the category has 4 toys that are not
   already shown higher up on the home page, so no toy is repeated. Style: assets/css/store/premium.css (.crow) */
(function (Z) {
  'use strict';
  const { esc } = Z;
  Z.homeSections = Z.homeSections || {};
  // a different soft brand tint for each row
  const TINTS = ['teal', 'pink', 'lav', 'gold'];
  Z.homeSections.categoryRows = function (d) {
    return (d.catRows || []).map((r, i) => `<section class="band crow t-${TINTS[i % TINTS.length]}"><div class="wrap">
      <div class="sechead"><div><span class="kicker">${esc(r.cat.count ? r.cat.count + (r.cat.count === 1 ? ' toy' : ' toys') : 'Category')}</span><h2>${esc(r.cat.name)}</h2></div><a class="btn ghost" href="/c/${esc(r.cat.slug)}">See all</a></div>
      <div class="grid">${r.items.map(d.card).join('')}</div></div></section>`).join('');
  };
})(window.ZKS);
