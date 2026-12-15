/* Home page section: "Shop by category" – one tile per category (Admin → Categories; a category photo replaces the cartoon).
   Style: assets/css/store/home.css (.catgrid, .cat) */
(function (Z) {
  'use strict';
  const { esc, art } = Z;
  Z.homeSections = Z.homeSections || {};
  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  Z.homeSections.shopByCategory = function (d) {
    const { CATS } = d;
    return `<section class="band cband"><div class="wrap">
      <div class="sechead"><div><h2>Shop by category</h2><p>Browse toys by type, from baby toys to ride-ons.</p></div></div>
      <div class="catgrid">${CATS.map((c) => { return `<a class="cat" href="/c/${esc(c.slug)}"><div class="art">${c.image ? `<img class="cimg" src="${esc(c.image)}" alt="" loading="lazy">` : `<div class="m">${art(c.art, c.color)}</div>`}</div>${esc(c.name)}${c.count ? `<small>${c.count} ${c.count === 1 ? 'toy' : 'toys'}</small>` : ''}</a>`; }).join('')}</div></div></section>`;
  };
})(window.ZKS);
