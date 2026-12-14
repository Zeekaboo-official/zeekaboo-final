/* Zeekaboo store – product card used in every product list (home, shop, category, search, "You may also like"). */
(function (Z) {
  'use strict';
  const { esc, rs, C, TINT, art, onC, ageText } = Z;

  const badgeColor = (b) => (b === 'Sale' ? C.pink : b === 'New' ? C.teal : C.ink);
  const productCache = new Map();

  function card(x) {
    productCache.set(String(x.id), x);
    const img = x.images && x.images[0];
    const out = x.stock <= 0;
    return `<article class="card" style="--cc:${C[x.color] || C.pink};--con:${onC(x.color)}">
      <a class="pic${img ? ' has-img' : ''}" href="/p/${esc(x.slug)}" style="background:${TINT[x.color] || TINT.pink}" aria-label="${esc(x.name)}">${x.badge ? `<span class="badge" style="background:${badgeColor(x.badge)}">${esc(x.badge)}</span>` : ''}${out ? '<span class="oos">Sold out</span>' : ''}${img ? `<img src="${esc(img.small)}" alt="" loading="lazy">` : art(x.art, x.color)}</a>
      <div class="body"><span class="ag">${ageText(x.ages)}</span><h3><a href="/p/${esc(x.slug)}">${esc(x.name)}</a></h3>
      <div class="price"><b>${rs(x.price)}</b>${x.compare_at && x.compare_at > x.price ? `<s>${rs(x.compare_at)}</s>` : ''}</div>
      <button class="add" type="button" data-add="${x.id}"${out ? ' disabled' : ''}>${out ? 'Sold out' : 'Add to cart'}</button></div></article>`;
  }

  // "Add to cart" buttons on product cards
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b) { const p = productCache.get(b.dataset.add); if (p) Z.addToCart(p, 1); }
  });

  Object.assign(Z, { badgeColor, productCache, card });
})(window.ZKS);
