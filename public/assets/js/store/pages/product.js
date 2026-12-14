/* Zeekaboo store – product details page: photo gallery, price, stock, quantity,
   Add to cart, Buy now, Ask on WhatsApp, delivery facts and "You may also like". */
(function (Z) {
  'use strict';
  const { $, $$, esc, rs, C, TINT, art, api } = Z;

  async function product(slug, routeData) {
    const S = Z.S; const BOOT = Z.BOOT; const METHOD = Z.METHOD;
    const d = routeData.product && routeData.product.slug === slug ? routeData : await api('/products/' + encodeURIComponent(slug));
    const p = d.product; Z.productCache.set(String(p.id), p);
    Z.setTitle(p.name);
    const out = p.stock <= 0; const low = !out && p.stock <= (S.lowStockAlert || 3);
    const imgs = p.images || [];
    const ship = S.delivery;
    Z.app.innerHTML = `<div class="wrap"><div class="pdp">
      <div><div class="crumbs" style="padding-top:4px"><a href="/">Home</a> / ${p.category ? `<a href="/c/${esc(p.category.slug)}">${esc(p.category.name)}</a> / ` : ''}${esc(p.name)}</div>
        <div class="gal-main${imgs.length ? ' has-img' : ''}" id="galMain" style="background:${TINT[p.color] || TINT.pink}">${p.badge ? `<span class="badge" style="background:${Z.badgeColor(p.badge)}">${esc(p.badge)}</span>` : ''}${imgs.length ? `<img src="${esc(imgs[0].large)}" alt="${esc(p.name)}">` : art(p.art, p.color)}</div>
        ${imgs.length > 1 ? `<div class="thumbs" id="thumbs">${imgs.map((im, i) => `<button type="button" data-i="${i}" aria-label="Photo ${i + 1}" aria-current="${i === 0}"><img src="${esc(im.small)}" alt=""></button>`).join('')}</div>` : ''}
      </div>
      <div class="pinfo">
        <h1>${esc(p.name)}</h1>
        <div class="price"><b>${rs(p.price)}</b>${p.compare_at && p.compare_at > p.price ? `<s>${rs(p.compare_at)}</s> <span class="badge" style="position:static;background:${C.pink}">Save ${rs(p.compare_at - p.price)}</span>` : ''}</div>
        <span class="stock${out ? ' out' : low ? ' low' : ''}">${out ? 'Out of stock' : low ? `Only ${p.stock} left` : 'In stock'}</span>
        ${p.description ? `<p class="desc">${esc(p.description)}</p>` : ''}
        <div class="tagrow">${(p.ages || []).map((a) => `<a href="/shop?age=${encodeURIComponent(a)}">Age ${esc(a)}${a === '9+' ? '' : ' yrs'}</a>`).join('')}${p.category ? `<a href="/c/${esc(p.category.slug)}">${esc(p.category.name)}</a>` : ''}</div>
        <div class="buy">${out ? '' : `<div class="qty"><button type="button" id="qm" aria-label="One less">−</button><span id="qv">1</span><button type="button" id="qp" aria-label="One more">+</button></div>
          <button class="btn pink" type="button" id="addBtn">Add to cart</button><button class="btn teal" type="button" id="buyBtn">Buy now</button>`}
          <a class="btn ghost" target="_blank" rel="noopener" href="${esc(Z.waLink(`Hi Zeekaboo! I am interested in: ${p.name} (${rs(p.price)})\n${Z.R.href()}`))}">${out ? 'Ask on WhatsApp when it is back' : 'Ask on WhatsApp'}</a></div>
        <div class="facts">
          <div>🚚 Karachi: ${ship.karachiFee ? rs(ship.karachiFee) : 'free'} · ${esc(ship.karachiDays)}</div>
          <div>📦 Rest of Pakistan: ${ship.otherFee ? rs(ship.otherFee) : 'free'} · ${esc(ship.otherDays)}</div>
          ${ship.freeOver ? `<div>🎁 Free delivery on orders over ${rs(ship.freeOver)}</div>` : ''}
          <div>💳 ${BOOT.paymentMethods.map((m) => METHOD[m][0]).join(' · ')}</div>
        </div>
      </div></div></div>
    ${d.related && d.related.length ? `<section class="band cband pat" style="--bandc:#DDF4F1;--sq:var(--teal)"><div class="wrap"><div class="sechead"><div><h2>You may also like</h2></div></div><div class="grid" style="margin-top:22px">${d.related.map(Z.card).join('')}</div></div></section>` : ''}`;
    // Photo thumbnails
    if (imgs.length > 1) $('#thumbs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const im = imgs[+b.dataset.i]; $('#galMain img').src = im.large; $$('#thumbs button').forEach((x) => x.setAttribute('aria-current', String(x === b))); });
    // Quantity, Add to cart, Buy now
    if (!out) {
      let qty = 1; const max = Math.min(p.stock, 99);
      const upd = () => { $('#qv').textContent = qty; };
      $('#qm').addEventListener('click', () => { qty = Math.max(1, qty - 1); upd(); });
      $('#qp').addEventListener('click', () => { if (qty >= max) Z.toast(`Only ${p.stock} in stock`); qty = Math.min(max, qty + 1); upd(); });
      $('#addBtn').addEventListener('click', () => Z.addToCart(p, qty));
      $('#buyBtn').addEventListener('click', () => { const cart = Z.state.cart; Z.remember(p); cart.items[p.id] = Math.min(max, Math.max(cart.items[p.id] || 0, qty)); Z.saveCart(); Z.go('/checkout'); });
    }
  }

  Z.product = product;
})(window.ZKS);
