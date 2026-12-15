/* Home page promo banners – each with its own layout, all using real shop data only:
   promoDelivery – wide berry strip: free delivery (Admin → Settings → Delivery), delivery times, payment methods.
   promoPair     – New arrivals (real count of new toys), Special offers (only when toys really have a lower price)
                   and Coming soon (newsletter sign-up) cards side by side.
   Style: assets/css/store/premium.css (.promo-strip, .promo-pair) */
(function (Z) {
  'use strict';
  const { esc } = Z;
  Z.homeSections = Z.homeSections || {};
  const rs = (n) => 'Rs ' + Number(n).toLocaleString('en-PK');
  const I = (p) => `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

  Z.homeSections.promoDelivery = function (d) {
    const dl = d.S.delivery || {}; const over = Number(dl.freeOver) || 0;
    const allFree = !Number(dl.karachiFee) && !Number(dl.otherFee);
    const pays = (d.BOOT.paymentOptions || []).map((o) => o.id);
    const items = [];
    if (allFree || over) items.push([I('<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'), allFree ? 'Free delivery' : 'Free delivery over ' + rs(over), 'All over Pakistan']);
    if (dl.karachiDays) items.push([I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'), 'Karachi in ' + dl.karachiDays, dl.otherDays ? 'Other cities in ' + dl.otherDays : '']);
    if (pays.includes('cod')) items.push([I('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'), 'Cash on delivery', 'Pay when it arrives']);
    if (pays.includes('online')) items.push([I('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'), 'Secure online payment', 'Cards and wallets via PayFast']);
    if (!items.length) return '';
    return `<section class="promo-strip" aria-label="Delivery and payment"><div class="wrap">
      <div class="ps-head"><span class="ps-k">Zeekaboo delivers</span><h2>${allFree ? 'Free delivery on every order' : over ? 'Free delivery on orders over ' + esc(rs(over)) : 'Delivery across Pakistan'}</h2><a class="btn gold" href="/shop">Shop now</a></div>
      <ul class="ps-list">${items.map(([ic, t, s]) => `<li>${ic}<div><b>${esc(t)}</b>${s ? `<span>${esc(s)}</span>` : ''}</div></li>`).join('')}</ul></div></section>`;
  };

  Z.homeSections.promoPair = function (d) {
    const p = (d.home && d.home.promo) || {};
    const pic = (list) => { const x = (list || []).find((q) => q.images && q.images[0]); return x ? `<img src="${esc(x.images[0].small)}" alt="" loading="lazy">` : ''; };
    const cards = [];
    if (p.newCount) cards.push(`<a class="pp pp-new" href="/shop?type=new"><div><span class="pp-k">Just in</span><h3>New arrivals</h3><p>${p.newCount} new ${p.newCount === 1 ? 'toy' : 'toys'} in the shop</p><span class="pp-go">Shop new toys</span></div>${pic(d.home.fresh)}</a>`);
    if (p.maxOff && p.saleCount) cards.push(`<a class="pp pp-sale" href="/shop?type=sale"><div><span class="pp-k">Special offers</span><h3>Up to ${p.maxOff}% off</h3><p>${p.saleCount} ${p.saleCount === 1 ? 'toy' : 'toys'} with a lower price</p><span class="pp-go">See the offers</span></div><span class="pp-pc">${p.maxOff}<small>%<br>OFF</small></span></a>`);
    cards.push(`<a class="pp pp-soon" href="#newsEmail" data-news><div><span class="pp-k">Coming soon</span><h3>More toys on the way</h3><p>Join our email list to hear first about new toys and offers.</p><span class="pp-go">Get notified</span></div><svg class="pp-gift" viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="28" width="44" height="30" rx="4" fill="#F7457A"/><rect x="6" y="20" width="52" height="12" rx="3" fill="#FF8FB0"/><rect x="28" y="20" width="8" height="38" fill="#FFB81C"/><path d="M32 20c-6-10-18-10-15-3 2 4 10 3 15 3zM32 20c6-10 18-10 15-3-2 4-10 3-15 3z" fill="#FFB81C"/></svg></a>`);
    return `<section class="band promo-pair-band"><div class="wrap"><div class="promo-pair n${cards.length}">${cards.join('')}</div></div></section>`;
  };
  Z.homeSections.promoPair.after = function () {
    document.querySelectorAll('.pp[data-news]').forEach((a) => a.addEventListener('click', (e) => { const f = document.getElementById('newsEmail'); if (!f) return; e.preventDefault(); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => f.focus({ preventScroll: true }), 400); }));
  };
})(window.ZKS);
