/* Home page section: "New arrivals" – the 8 newest products. Hidden when there are none.
   Product tile: assets/js/store/product-card.js. Style: assets/css/store/products.css */
(function (Z) {
  'use strict';
  const { deco } = Z;
  Z.homeSections = Z.homeSections || {};
  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  Z.homeSections.newArrivals = function (d) {
    const { fresh, card } = d;
    return `${fresh.items.length ? `<section class="band cband pat" style="--bandc:#FFFFFF;--sq:#9B7BE0">${deco('#EDE6FB', ['#FFB81C', '#F7457A', '#22BDB5', '#22BDB5'])}<div class="wrap">
      <div class="sechead"><div><h2>New arrivals</h2><p>New toys arrive every week.</p></div><a class="btn ghost" href="/shop?sort=new">See what's new</a></div>
      <div class="grid" style="margin-top:22px">${fresh.items.map(card).join('')}</div></div></section>` : ''}`;
  };
})(window.ZKS);
