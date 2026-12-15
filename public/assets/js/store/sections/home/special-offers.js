/* Home page section: "Special offers" – toys in stock whose price is lower than their old price (set in Admin → Products:
   "Price" and "Old price"), not already shown in Top picks. Shown only when there are at least 4 (one full row). Style: assets/css/store/products.css (.grid, .card) */
(function (Z) {
  'use strict';
  Z.homeSections = Z.homeSections || {};
  Z.homeSections.specialOffers = function (d) {
    const { offers, card } = d;
    return offers.items.length ? `<section class="band cband" style="--bandc:#FFEAF0"><div class="wrap">
      <div class="sechead"><div><h2>Special offers</h2><p>Lower prices on selected toys, while stock lasts.</p></div><a class="btn ghost" href="/shop?type=sale">See all offers</a></div>
      <div class="grid" style="margin-top:22px">${offers.items.map(card).join('')}</div></div></section>` : '';
  };
})(window.ZKS);
