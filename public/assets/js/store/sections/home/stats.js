/* Home section: numbers band – four facts in a clean row:
     • products in the shop and toy categories: counted live from the database (e.g. 523 products → "500+")
     • delivery across Pakistan and secure checkout: services the shop really offers
   In Admin → Settings → "Numbers section" the owner can hide the section, or show their own confirmed figures
   (e.g. "2,500+ Happy Orders") instead of the two counted ones. Nothing is shown that the data does not support.
   Style: assets/css/store/home.css + premium.css (.stats) */
(function (Z) {
  'use strict';
  const { esc } = Z;
  Z.homeSections = Z.homeSections || {};
  // 7 → "7", 48 → "48", 120 → "100+", 523 → "500+", 1840 → "1,800+"
  const nice = (n) => {
    if (n < 100) return String(n);
    const step = n < 1000 ? 50 : 100;
    return (Math.floor(n / step) * step).toLocaleString('en-US') + '+';
  };
  Z.homeSections.stats = (d) => {
    const S = d.S; const c = d.BOOT.counts || {};
    if (S.statsHidden || !c.products) return '';
    const own = S.stats && S.stats.items && S.stats.items.length ? S.stats.items : null;
    const items = (own || [
      { value: nice(c.products), label: c.products === 1 ? 'Product' : 'Products', text: 'Toys, games and gifts in our shop.' },
      { value: String(c.categories), label: c.categories === 1 ? 'Toy category' : 'Toy categories', text: 'From baby toys to ride-ons.' },
    ]).concat([
      { value: 'Nationwide', label: 'Delivery across Pakistan', text: 'To your door, anywhere in Pakistan.' },
      { value: 'Secure', label: 'Secure checkout', text: d.BOOT.paymentMethods.includes('payfast') ? 'Online payments through PayFast.' : 'Simple, safe ordering.' },
    ]).slice(0, 4);
    const title = (S.stats && S.stats.title) || 'Zeekaboo in numbers';
    return `<section class="stats" aria-label="${esc(title)}"><div class="wrap">
      <h2 class="stats-h">${esc(title)}</h2>
      <div class="stats-g">${items.map((x, i) => `<div class="stat s${i}"><div class="stat-n">${esc(x.value)}</div>${x.label ? `<h3>${esc(x.label)}</h3>` : ''}${x.text ? `<p>${esc(x.text)}</p>` : ''}</div>`).join('')}</div>
    </div></section>`;
  };
})(window.ZKS);
