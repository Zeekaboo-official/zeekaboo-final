/* Home page section: "Top picks" – products marked "Top pick" in Admin → Products (up to 8).
   Hidden when no product is marked "Top pick".
   Product tile: assets/js/store/product-card.js. Style: assets/css/store/products.css (.grid, .card) */
(function (Z) {
  'use strict';
  const { deco } = Z;
  Z.homeSections = Z.homeSections || {};
  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  Z.homeSections.topPicks = function (d) {
    const { featured, card } = d;
    return `${featured.items.length ? `<section class="band cband pat" style="--bandc:#DDF4F1;--sq:var(--teal)">${deco('#B9EBE5', ['#F7457A', '#FFB81C', '#F7457A', '#9B7BE0'])}<div class="wrap">
      <div class="sechead"><div><h2>Top picks</h2><p>Our favourite toys right now, picked by the Zeekaboo team.</p></div><a class="btn ghost" href="/shop?type=featured">See all top picks</a></div>
      <div class="grid" style="margin-top:22px">${featured.items.map(card).join('')}</div></div></section>` : ''}`;
  };
})(window.ZKS);
