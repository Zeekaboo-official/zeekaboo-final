/* Home section: numbers band ("2,500+ Happy Orders · 500+ Toys & Products").
   The numbers, labels and texts are edited in Admin → Settings → "Numbers section" and the section only appears when
   it is switched on there, so only figures the shop owner has confirmed are shown. Style: assets/css/store/home.css (.stats) */
(function (Z) {
  'use strict';
  const { esc } = Z;
  Z.homeSections = Z.homeSections || {};
  Z.homeSections.stats = (d) => {
    const st = d.S.stats;
    if (!st || !st.items || !st.items.length) return '';
    return `<section class="stats" aria-label="${esc(st.title || 'Zeekaboo in numbers')}"><div class="wrap">
      ${st.title ? `<h2 class="stats-h">${esc(st.title)}</h2>` : ''}
      <div class="stats-g">${st.items.map((x, i) => `<div class="stat s${i}"><div class="stat-n">${esc(x.value)}</div>${x.label ? `<h3>${esc(x.label)}</h3>` : ''}${x.text ? `<p>${esc(x.text)}</p>` : ''}</div>`).join('')}</div>
    </div></section>`;
  };
})(window.ZKS);
