/* Home page section: Trust row – four small promises under the hero (delivery, payment, WhatsApp, gift wrapping).
   Style: assets/css/store/home.css (.trust) */
(function (Z) {
  'use strict';
  Z.homeSections = Z.homeSections || {};
  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  Z.homeSections.trust = function (d) {
    const { BOOT } = d;
    return `<section class="trust" aria-label="Why shop with us"><div class="wrap">
      <div class="ti"><div class="ic" style="background:var(--pinkl)"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#F7457A" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M2 7h11v9H2zM13 10h4l3 3v3h-7z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/></svg></div><div><b>Nationwide delivery</b><span>Anywhere in Pakistan</span></div></div>
      <div class="ti"><div class="ic" style="background:var(--goldl)"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#D99400" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg></div><div><b>${BOOT.paymentMethods.includes('cod') ? 'Cash on Delivery' : 'Easy payment'}</b><span>${BOOT.paymentMethods.includes('payfast') ? 'or pay by card & wallet' : 'Pay when it arrives'}</span></div></div>
      <div class="ti"><div class="ic" style="background:var(--aqua)"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#159E98" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/></svg></div><div><b>Order on WhatsApp</b><span>Just send us a message</span></div></div>
      <div class="ti"><div class="ic" style="background:var(--lav)"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#2A1650" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z"/></svg></div><div><b>Gift wrapping</b><span>Ready for birthdays</span></div></div>
    </div></section>`;
  };
})(window.ZKS);
