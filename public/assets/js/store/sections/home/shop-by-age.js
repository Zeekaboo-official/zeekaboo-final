/* Home page section: "Shop by age" – the four age cards. Ages and labels: AGES in assets/js/store/core.js.
   Style: assets/css/store/home.css (.ages, .age) */
(function (Z) {
  'use strict';
  const { C, deco, AGES } = Z;
  Z.homeSections = Z.homeSections || {};
  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  // Tile colours: the darker shade of each brand colour, so the white text is easy to read (gold keeps dark text)
  const TILE = { pink: 'var(--pink-deep)', teal: 'var(--teal-deep)', lav: 'var(--lav-deep)', gold: C.gold };
  Z.homeSections.shopByAge = function () {
    return `<section class="band cband pat" style="--bandc:#FFF4D6;--sq:var(--gold)">${deco('#FFE3A0', ['#F7457A', '#22BDB5', '#9B7BE0', '#FFB81C'])}<div class="wrap">
      <div class="sechead"><div><h2>Shop by age</h2><p>Pick your child's age to see the right toys.</p></div></div>
      <div class="ages">${AGES.map((a) => `<a class="age" href="/shop?age=${encodeURIComponent(a.id)}" style="background:${TILE[a.c] || C[a.c]};color:${a.c === 'gold' ? C.ink : '#fff'}"><span class="n">${a.id}</span><span><b>${a.label}</b><small>${a.id === '9+' ? '9 years and up' : a.id.replace('-', ' to ') + ' years'}</small></span></a>`).join('')}</div></div></section>`;
  };
})(window.ZKS);
