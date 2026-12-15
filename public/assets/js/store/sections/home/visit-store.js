/* Home page section: "Come and visit us" – address, hours, phone, directions and WhatsApp (questions) buttons
   (address/hours/phone: Admin → Settings). Style: assets/css/store/home.css (.store, .front, .info) */
(function (Z) {
  'use strict';
  const { esc } = Z;
  Z.homeSections = Z.homeSections || {};
  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  Z.homeSections.visitStore = function (d) {
    const { S } = d;
    return `<section class="band store cband"><div class="wrap">
      <div class="info"><div class="sechead"><div><h2>Come and visit us</h2><p>See the toys up close, bring the kids along and get your gifts wrapped.</p></div></div>
        <dl><dt>Address</dt><dd>${esc(S.address)}</dd>${S.hours ? `<dt>Hours</dt><dd>${esc(S.hours)}</dd>` : ''}${S.phone ? `<dt>Phone</dt><dd>${esc(S.phone)}</dd>` : ''}<dt>Shop</dt><dd>Online at ${esc(Z.R.host().replace(/^www\./, ''))} or in store</dd></dl>
        <div style="display:flex;flex-wrap:wrap;gap:12px;align-self:end"><a class="btn teal" href="${esc(Z.mapsLink)}" target="_blank" rel="noopener">Get directions</a><a class="btn ghost" href="${esc(Z.waLink('Hi Zeekaboo!'))}" target="_blank" rel="noopener">Chat on WhatsApp</a></div></div>
    </div></section>`;
  };
})(window.ZKS);
