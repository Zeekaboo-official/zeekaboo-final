/* Home page section: "Shop by category" – one tile per category (Admin → Categories; a category photo replaces the cartoon).
   Style: assets/css/store/home.css (.catgrid, .cat) */
(function (Z) {
  'use strict';
  const { esc, art, TINT, deco } = Z;
  Z.homeSections = Z.homeSections || {};
  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  Z.homeSections.shopByCategory = function (d) {
    const { CATS } = d;
    return `<section class="band cband pat" style="--bandc:#FFE6EE;--sq:var(--pink)">${deco('#FFC9DA', ['#FFB81C', '#9B7BE0', '#22BDB5', '#F7457A'])}<div class="wrap">
      <div class="sechead"><div><h2>Shop by category</h2><p>Browse toys by type, from baby toys to ride-ons.</p></div></div>
      <div class="catgrid">${CATS.map((c) => { const ex = c.extra || []; return `<a class="cat" href="/c/${esc(c.slug)}" style="background:${TINT[c.color] || TINT.pink}"><div class="art">${c.image ? `<img class="cimg" src="${esc(c.image)}" alt="" loading="lazy">` : `<div class="m">${art(c.art, c.color)}</div>`}${!c.image && ex[0] ? `<div class="s a">${art(ex[0][0], ex[0][1])}</div>` : ''}${!c.image && ex[1] ? `<div class="s b">${art(ex[1][0], ex[1][1])}</div>` : ''}</div>${esc(c.name)}</a>`; }).join('')}</div></div></section>`;
  };
})(window.ZKS);
