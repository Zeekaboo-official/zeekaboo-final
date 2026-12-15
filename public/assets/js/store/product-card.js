/* Zeekaboo store – product card used in every product list (home, shop, category, search, "You may also like"). */
(function (Z) {
  'use strict';
  const { esc, rs, C, TINT, art, onC, ageText } = Z;

  // Badge colours: dark enough for white text to be easy to read
  const badgeColor = (b) => (b === 'Sale' ? 'var(--pink-deep)' : b === 'New' ? 'var(--teal-deep)' : C.ink);
  const productCache = new Map();

  // Every card has the same parts in the same places: picture (photo, or the cartoon until a photo is uploaded),
  // badges, age, name (two lines at most), price with the old price and % off when on sale, and the Add to cart button.
  function card(x) {
    productCache.set(String(x.id), x);
    const img = x.images && x.images[0];
    const out = x.stock <= 0;
    const sale = x.compare_at && x.compare_at > x.price;
    const off = sale ? Math.round((1 - x.price / x.compare_at) * 100) : 0;
    const link = '/p/' + esc(x.slug);
    return `<article class="card" style="--cc:${C[x.color] || C.pink};--con:${onC(x.color)}">
      <a class="pic${img ? ' has-img' : ''}" href="${link}" style="background:${TINT[x.color] || TINT.pink}" aria-label="${esc(x.name)}">${x.badge ? `<span class="badge" style="background:${badgeColor(x.badge)}">${esc(x.badge)}</span>` : ''}${out ? '<span class="oos">Sold out</span>' : ''}${img ? `<img src="${esc(img.small)}" alt="${esc(x.name)}" loading="lazy" decoding="async" width="600" height="600">` : art(x.art, x.color)}</a>
      <div class="body">${x.ages && x.ages.length ? `<span class="ag">${ageText(x.ages)}</span>` : ''}<h3><a href="${link}">${esc(x.name)}</a></h3>
      <div class="price"><b>${rs(x.price)}</b>${sale ? `<s>${rs(x.compare_at)}</s><span class="off">-${off}%</span>` : ''}</div>
      <button class="add" type="button" data-add="${x.id}"${out ? ' disabled' : ''}>${out ? 'Sold out' : 'Add to cart'}</button></div></article>`;
  }

  // "Add to cart" buttons on product cards
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b) { const p = productCache.get(b.dataset.add); if (p) Z.addToCart(p, 1); }
  });

  Object.assign(Z, { badgeColor, productCache, card });
})(window.ZKS);
