/* Home page section: "Visit our store" – shop-front drawing, address, hours, phone, directions and WhatsApp buttons
   (address/hours/phone: Admin → Settings). Style: assets/css/store/home.css (.store, .front, .info) */
(function (Z) {
  'use strict';
  const { esc, deco } = Z;
  Z.homeSections = Z.homeSections || {};
  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  Z.homeSections.visitStore = function (d) {
    const { S } = d;
    return `<section class="band store cband" style="--bandc:#FFF4D6">${deco('#FFE3A0', ['#FFB81C', '#F7457A', '#22BDB5', '#22BDB5'])}<div class="wrap">
      <div class="front" aria-label="Drawing of the ${esc(S.storeName)} shop front"><div class="sign">${Z.LOGO}</div><div class="glass">
        <div><i style="width:22%;height:40%;background:var(--pink)"></i><i style="width:18%;height:62%;background:var(--gold)"></i><i style="width:26%;height:30%;background:var(--ink);border-radius:50%"></i></div>
        <div class="door"><span>OPEN</span>${esc(Z.R.host().replace(/^www\./, ''))}</div>
        <div><i style="width:26%;height:30%;background:var(--teal);border-radius:50%"></i><i style="width:20%;height:52%;background:var(--pink)"></i><i style="width:22%;height:38%;background:var(--gold)"></i></div></div></div>
      <div class="info"><div class="sechead" style="--sq:#9B7BE0"><h2>Come and visit us</h2></div>
        <p style="color:var(--soft);margin:10px 0 0">See the toys up close, bring the kids along and get your gifts wrapped.</p>
        <dl><dt>Address</dt><dd>${esc(S.address)}</dd>${S.hours ? `<dt>Hours</dt><dd>${esc(S.hours)}</dd>` : ''}${S.phone ? `<dt>Phone</dt><dd>${esc(S.phone)}</dd>` : ''}<dt>Order</dt><dd>Online, on WhatsApp or in store</dd></dl>
        <div style="display:flex;flex-wrap:wrap;gap:12px"><a class="btn teal" href="${esc(Z.mapsLink)}" target="_blank" rel="noopener">Get directions</a><a class="btn ghost" href="${esc(Z.waLink('Hi Zeekaboo!'))}" target="_blank" rel="noopener">Chat on WhatsApp</a></div></div>
    </div></section>`;
  };
})(window.ZKS);
