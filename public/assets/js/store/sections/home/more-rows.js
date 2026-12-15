/* Home page sections that use the shop's real data:
   trending       – "Trending now": toys bought most in the last 30 days (real orders, not cancelled). Hidden while
                    there are no recent orders.
   popularByAge   – "Popular toys by age": tabs 0–2, 3–5, 6–8, 9+ with that age group's toys.
   allToys        – "All toys": a selection from the whole shop with "Shop all toys" / "View all toys" buttons.
   recentlyAdded  – "Recently added": the newest toys not shown higher up.
   brandPromo     – "Why families choose Zeekaboo": the brand section with the shop's real facts (store address,
                    delivery and payment from the settings).
   Style: assets/css/store/premium.css (.age-tabs, .brand-band) */
(function (Z) {
  'use strict';
  const { esc, $, $$, AGES } = Z;
  Z.homeSections = Z.homeSections || {};

  Z.homeSections.trending = function (d) {
    if (!d.trending.items.length) return '';
    return `<section class="band trend"><div class="wrap">
      <div class="sechead"><div><span class="kicker">Trending now</span><h2>What families are buying</h2><p>The toys ordered most in the last 30 days.</p></div><a class="btn ghost" href="/shop?sort=best">See best sellers</a></div>
      <div class="grid" style="margin-top:22px">${d.trending.items.map(d.card).join('')}</div></div></section>`;
  };

  Z.homeSections.popularByAge = function (d) {
    if (!d.ages.length) return '';
    const label = (id) => { const a = (AGES || []).find((x) => x.id === id); return a ? a.label : id; };
    return `<section class="band by-age"><div class="wrap">
      <div class="sechead"><div><span class="kicker">For every age</span><h2>Popular toys by age</h2><p>Choose an age group to see toys made for it.</p></div></div>
      <div class="age-tabs" role="tablist" aria-label="Age groups">${d.ages.map((a, i) => `<button type="button" role="tab" id="agt-${i}" aria-controls="agp-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><b>${esc(a.age === '9+' ? '9+' : a.age)} yrs</b><span>${esc(label(a.age))}</span></button>`).join('')}</div>
      ${d.ages.map((a, i) => `<div class="age-panel" role="tabpanel" id="agp-${i}" aria-labelledby="agt-${i}"${i ? ' hidden' : ''}>
        <div class="grid">${a.items.slice(0, 4).map(d.card).join('')}</div>
        <p class="age-more"><a class="btn ghost" href="/shop?age=${encodeURIComponent(a.age)}">All toys for ${esc(a.age === '9+' ? '9+' : a.age)} years</a></p></div>`).join('')}
    </div></section>`;
  };
  Z.homeSections.popularByAge.after = function () {
    const tabs = $$('.age-tabs [role=tab]'); if (!tabs.length) return;
    const pick = (i, focus) => tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; $('#agp-' + k).hidden = k !== i; if (k === i && focus) t.focus(); });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') pick((i + 1) % tabs.length, true); if (e.key === 'ArrowLeft') pick((i - 1 + tabs.length) % tabs.length, true); });
    });
  };

  // "All toys": a selection from the whole shop with a button to the All toys page (/shop)
  Z.homeSections.allToys = function (d) {
    if (!d.allToys.items.length) return '';
    return `<section class="band all-toys"><div class="wrap">
      <div class="sechead"><div><span class="kicker">Our shop</span><h2>All toys</h2><p>${d.allToys.total ? `${d.allToys.total} ${d.allToys.total === 1 ? 'toy' : 'toys'} for every age – ` : ''}browse the whole Zeekaboo collection.</p></div><a class="btn pink" href="/shop">Shop all toys</a></div>
      <div class="grid" style="margin-top:22px">${d.allToys.items.map(d.card).join('')}</div>
      <p class="all-more"><a class="btn ghost" href="/shop">View all toys</a></p></div></section>`;
  };

  Z.homeSections.recentlyAdded = function (d) {
    if (!d.recent.items.length) return '';
    return `<section class="band recent"><div class="wrap">
      <div class="sechead"><div><span class="kicker">Just added</span><h2>Recently added</h2><p>The newest toys in our shop.</p></div><a class="btn ghost" href="/shop?sort=new">See all, newest first</a></div>
      <div class="grid" style="margin-top:22px">${d.recent.items.map(d.card).join('')}</div></div></section>`;
  };

  Z.homeSections.brandPromo = function (d) {
    const S = d.S; const dl = S.delivery || {}; const over = Number(dl.freeOver) || 0;
    const pays = (d.BOOT.paymentOptions || []).map((o) => o.id);
    const facts = [];
    if (d.CATS.length) facts.push(['Toys for every age', `${d.CATS.length} categories, from baby toys to games and ride-ons.`]);
    facts.push(['Delivery across Pakistan', over ? `Free delivery on orders over Rs ${over.toLocaleString('en-PK')}.` : 'Delivered to your door, anywhere in Pakistan.']);
    if (pays.length) facts.push(['Easy payment', [pays.includes('online') ? 'Secure online payment' : '', pays.includes('cod') ? 'cash on delivery' : '', pays.includes('bank') ? 'bank transfer' : ''].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()) + '.']);
    if (S.address) facts.push(['Visit our store', S.address]);
    return `<section class="brand-band"><div class="wrap">
      <div class="bb-main"><img class="bb-logo" src="${Z.ROOT}assets/images/logo-white.svg" alt="${esc(S.storeName)}" width="230" height="60" loading="lazy" decoding="async">
        <h2>Why families choose Zeekaboo</h2><p>A Karachi toy shop for children of every age – safe, fun toys and gifts, chosen with care.</p>
        <div class="ctas"><a class="btn gold" href="/shop">Shop all toys</a><a class="btn line" href="/page/about">About us</a></div></div>
      <ul class="bb-facts">${facts.map(([t, x]) => `<li><b>${esc(t)}</b><span>${esc(x)}</span></li>`).join('')}</ul></div></section>`;
  };
})(window.ZKS);
