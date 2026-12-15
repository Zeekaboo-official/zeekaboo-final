/* Zeekaboo store – product details page: photo gallery, price, stock, quantity,
   Add to cart, Buy now, Order on WhatsApp (message with product, price, quantity, code and link), product details,
   delivery facts and "You may also like". */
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
    const sale = p.compare_at && p.compare_at > p.price;
    const off = sale ? Math.round((1 - p.price / p.compare_at) * 100) : 0;
    const ageTxt = (p.ages || []).map((a) => (a === '9+' ? '9+ years' : a + ' years')).join(', ');
    // WhatsApp order message: product, price, quantity, code and link (quantity follows the − / + buttons)
    const waMsg = (q) => [`Hi Zeekaboo! I would like to order:`, `• ${p.name}`, `• Price: ${rs(p.price)}${q > 1 ? ` × ${q} = ${rs(p.price * q)}` : ''}`, `• Quantity: ${q}`,
      p.sku ? `• Product code: ${p.sku}` : '', `${location.origin}/p/${p.slug}`].filter(Boolean).join('\n');
    const waAsk = `Hi Zeekaboo! Is "${p.name}" (${p.sku || rs(p.price)}) back in stock?\n${location.origin}/p/${p.slug}`;
    const IC = {
      truck: '<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
      box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
      gift: '<rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z"/>',
      pay: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    };
    const fact = (ic, html) => `<li><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[ic]}</svg><span>${html}</span></li>`;
    const payNames = (BOOT.paymentOptions || []).filter((o) => o.available).map((o) => (Z.PAYOPT[o.id] || METHOD[o.method] || [o.id])[0].replace(/ \(.*\)$/, ''));
    Z.app.innerHTML = `<div class="wrap"><nav class="crumbs pcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">›</span>${p.category ? `<a href="/c/${esc(p.category.slug)}">${esc(p.category.name)}</a><span aria-hidden="true">›</span>` : '<a href="/shop">All toys</a><span aria-hidden="true">›</span>'}<span aria-current="page">${esc(p.name)}</span></nav>
      <div class="pdp">
      <div class="gal">
        <div class="gal-main${imgs.length ? ' has-img' : ''}" id="galMain" style="background:${TINT[p.color] || TINT.pink}">${p.badge ? `<span class="badge" style="background:${Z.badgeColor(p.badge)}">${esc(p.badge)}</span>` : ''}${imgs.length ? `<img src="${esc(imgs[0].large)}" alt="${esc(p.name)}" width="1200" height="1200">` : art(p.art, p.color)}</div>
        ${imgs.length > 1 ? `<div class="thumbs" id="thumbs">${imgs.map((im, i) => `<button type="button" data-i="${i}" aria-label="Photo ${i + 1} of ${imgs.length}" aria-current="${i === 0}"><img src="${esc(im.small)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
      </div>
      <div class="pinfo">
        ${p.category ? `<a class="pcat" href="/c/${esc(p.category.slug)}">${esc(p.category.name)}</a>` : ''}
        <h1>${esc(p.name)}</h1>
        <div class="price"><b>${rs(p.price)}</b>${sale ? `<s>${rs(p.compare_at)}</s><span class="off">-${off}%</span><span class="save">You save ${rs(p.compare_at - p.price)}</span>` : ''}</div>
        <span class="stock${out ? ' out' : low ? ' low' : ''}">${out ? 'Out of stock' : low ? `Only ${p.stock} left` : 'In stock'}</span>
        ${p.description ? `<p class="desc">${esc(p.description)}</p>` : ''}
        <div class="buy">${out ? '' : `<div class="qty" role="group" aria-label="Quantity"><button type="button" id="qm" aria-label="One less">−</button><span id="qv" aria-live="polite">1</span><button type="button" id="qp" aria-label="One more">+</button></div>
          <button class="btn pink" type="button" id="addBtn">Add to cart</button><button class="btn teal" type="button" id="buyBtn">Buy now</button>`}</div>
        ${S.whatsapp ? `<a class="btn wabtn" id="waBtn" target="_blank" rel="noopener" href="${esc(Z.waLink(out ? waAsk : waMsg(1)))}">${Z.ICON.wa.replace('width="30" height="30"', 'width="22" height="22"')}${out ? 'Ask on WhatsApp when it is back' : 'Order on WhatsApp'}</a>` : ''}
        <dl class="specs">
          ${p.sku ? `<div><dt>Product code</dt><dd>${esc(p.sku)}</dd></div>` : ''}
          ${ageTxt ? `<div><dt>Age</dt><dd>${(p.ages || []).map((a) => `<a href="/shop?age=${encodeURIComponent(a)}">${esc(a === '9+' ? '9+ years' : a + ' years')}</a>`).join(', ')}</dd></div>` : ''}
          ${p.category ? `<div><dt>Category</dt><dd><a href="/c/${esc(p.category.slug)}">${esc(p.category.name)}</a></dd></div>` : ''}
          <div><dt>Availability</dt><dd>${out ? 'Out of stock' : low ? `Only ${p.stock} left` : 'In stock'}</dd></div>
        </dl>
        <ul class="facts">
          ${fact('truck', `<b>Karachi:</b> ${ship.karachiFee ? rs(ship.karachiFee) : 'free delivery'} · ${esc(ship.karachiDays)}`)}
          ${fact('box', `<b>Rest of Pakistan:</b> ${ship.otherFee ? rs(ship.otherFee) : 'free delivery'} · ${esc(ship.otherDays)}`)}
          ${ship.freeOver ? fact('gift', `Free delivery on orders over <b>${rs(ship.freeOver)}</b>`) : ''}
          ${payNames.length ? fact('pay', esc(payNames.join(' · '))) : ''}
        </ul>
      </div></div></div>
    ${d.related && d.related.length ? `<section class="band cband" style="--bandc:#F3EEFC"><div class="wrap"><div class="sechead"><div><h2>You may also like</h2><p>More toys from ${p.category ? esc(p.category.name) : 'our shop'}.</p></div>${p.category ? `<a class="btn ghost" href="/c/${esc(p.category.slug)}">See all ${esc(p.category.name)}</a>` : ''}</div><div class="grid" style="margin-top:22px">${d.related.map(Z.card).join('')}</div></div></section>` : ''}`;
    // Photo thumbnails
    if (imgs.length > 1) $('#thumbs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const im = imgs[+b.dataset.i]; $('#galMain img').src = im.large; $$('#thumbs button').forEach((x) => x.setAttribute('aria-current', String(x === b))); });
    // Quantity, Add to cart, Buy now
    if (!out) {
      let qty = 1; const max = Math.min(p.stock, 99);
      const upd = () => { $('#qv').textContent = qty; const wa = $('#waBtn'); if (wa) wa.href = Z.waLink(waMsg(qty)); };
      $('#qm').addEventListener('click', () => { qty = Math.max(1, qty - 1); upd(); });
      $('#qp').addEventListener('click', () => { if (qty >= max) Z.toast(`Only ${p.stock} in stock`); qty = Math.min(max, qty + 1); upd(); });
      $('#addBtn').addEventListener('click', () => Z.addToCart(p, qty));
      $('#buyBtn').addEventListener('click', () => { const cart = Z.state.cart; Z.remember(p); cart.items[p.id] = Math.min(max, Math.max(cart.items[p.id] || 0, qty)); Z.saveCart(); Z.go('/checkout'); });
    }
  }

  Z.product = product;
})(window.ZKS);
