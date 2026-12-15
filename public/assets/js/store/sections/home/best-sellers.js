/* Home page section: "Best sellers" – the toys sold most (from real orders that were not cancelled). Hidden until the
   shop has sales, and only with at least 4 toys not shown higher up (one full row). Style: assets/css/store/products.css (.grid, .card) */
(function (Z) {
  'use strict';
  Z.homeSections = Z.homeSections || {};
  Z.homeSections.bestSellers = function (d) {
    const { best, card } = d;
    return best.items.length ? `<section class="band cband" style="--bandc:#FFF4D6"><div class="wrap">
      <div class="sechead"><div><h2>Best sellers</h2><p>The toys families order most.</p></div><a class="btn ghost" href="/shop?sort=best">See all best sellers</a></div>
      <div class="grid" style="margin-top:22px">${best.items.map(card).join('')}</div></div></section>` : '';
  };
})(window.ZKS);
