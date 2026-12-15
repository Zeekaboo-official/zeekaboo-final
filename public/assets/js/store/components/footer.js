/* Component: footer area – newsletter form (with the WhatsApp updates link), footer columns, social icons, copyright line and the
   floating WhatsApp button.
   Links and texts: site-config.js (whatsappBand, newsletter, footerSupportLinks, footerUsefulLinks…).
   Address, hours, phone, email and social links (Facebook, Instagram, TikTok, YouTube): Admin → Settings.
   Style: assets/css/store/footer.css */
(function (Z) {
  'use strict';
  const { $, esc, ICON, waLink, api } = Z;
  Z.ui = Z.ui || {};

  // Social icons (simple outline drawings, same size and style as the rest of the site)
  const SOC = {
    facebook: ['Facebook', '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21z"/></svg>'],
    instagram: ['Instagram', '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>'],
    tiktok: ['TikTok', '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.3 2.3 1.6 3.7 3.9 3.9v2.7c-1.4.1-2.6-.3-3.9-1.1v5.9c0 3.4-2.3 5.6-5.4 5.6-3 0-5.2-2.3-5.2-5.2 0-3.3 2.9-5.6 6.2-5v2.9c-1.5-.4-3.2.4-3.2 2.1 0 1.3 1 2.3 2.3 2.3 1.4 0 2.4-.9 2.4-2.6V3z"/></svg>'],
    youtube: ['YouTube', '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.8zM10 15.1V8.9l5.2 3.1z"/></svg>'],
    whatsapp: ['WhatsApp', '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" stroke-linecap="round"/></svg>'],
  };

  Z.ui.socialIcons = function socialIcons(S) {
    const soc = S.social || {};
    const list = ['facebook', 'instagram', 'tiktok', 'youtube'].filter((k) => soc[k]).map((k) => [k, soc[k]]);
    if (S.whatsapp) list.push(['whatsapp', waLink('Hi Zeekaboo!')]);
    return list.length ? `<div class="fsoc">${list.map(([k, u]) => `<a class="si si-${k}" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${SOC[k][0]}" title="${SOC[k][0]}">${SOC[k][1]}</a>`).join('')}</div>` : '';
  };

  // Ways to pay, shown at the bottom of the footer (only the ones that can be used right now)
  Z.ui.payIcons = function payIcons() {
    const ready = new Set(((Z.BOOT && Z.BOOT.paymentOptions) || []).filter((o) => o.available).map((o) => o.method));
    const list = [];
    if (ready.has('cod')) list.push('Cash on Delivery');
    if (ready.has('payfast')) list.push('Visa', 'Mastercard', 'JazzCash', 'Easypaisa');
    if (ready.has('bank')) list.push('Bank transfer');
    return list.length ? `<ul class="paylist" aria-label="Ways to pay">${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  };

  // Pink "Be first to see new toys" band – no longer placed on pages (it repeated the newsletter row); its texts
  // (site-config.js → whatsappBand) are now used for the WhatsApp link under the newsletter form.
  Z.ui.whatsappBand = function whatsappBand() {
    const w = window.ZK_SITE.whatsappBand;
    return `<section class="join cband"><div class="wrap"><div><h2>${esc(w.title)}</h2><p>${esc(w.text)}</p></div>
      <a class="btn" href="${esc(waLink(w.message))}" target="_blank" rel="noopener">${esc(w.button)}</a></div></section>`;
  };

  Z.ui.footer = function footer(S, CATS, LOGO) {
    const SITE = window.ZK_SITE; const n = SITE.newsletter;
    const li = (l) => `<li>${l.href === '#cart' ? `<button type="button" data-open-cart>${esc(l.label)}</button>` : `<a href="${esc(l.href)}">${esc(l.label)}</a>`}</li>`;
    const contact = [
      S.address ? `<li class="fi"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span>${esc(S.address)}</span></li>` : '',
      S.hours ? `<li class="fi"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>${esc(S.hours)}</span></li>` : '',
      S.phone ? `<li class="fi"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg><a href="tel:${esc(S.phone.replace(/[^\d+]/g, ''))}">${esc(S.phone)}</a></li>` : '',
      S.email ? `<li class="fi"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></li>` : '',
    ].join('');
    return `
    <footer class="cband">
      <div class="wrap news">
        <div class="news-t"><h2>${esc(n.title)}</h2><p>${esc(n.text)}</p></div>
        <form class="news-f" id="newsForm" novalidate>
          <label class="sr" for="newsEmail">Email address</label>
          <div class="news-row"><input id="newsEmail" name="email" type="email" inputmode="email" autocomplete="email" placeholder="Enter your email address" maxlength="190" required>
            <button class="btn pink" type="submit" id="newsBtn">${esc(n.button)}</button></div>
          <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
          <p class="news-msg" id="newsMsg" role="status" aria-live="polite"></p>
          ${S.whatsapp ? `<a class="news-wa" href="${esc(waLink(SITE.whatsappBand.message))}" target="_blank" rel="noopener">${ICON.wa.replace('stroke="#fff"', 'stroke="#0E7F79"')}<span>${esc(SITE.whatsappBand.text)} <b>${esc(SITE.whatsappBand.button)}</b></span></a>` : ''}
        </form>
      </div>
      <div class="wrap fg">
        <div class="fbrand"><a class="flogo" href="/" aria-label="${esc(S.storeName)} home">${LOGO}</a><div class="tag">${esc((S.tagline || '').toUpperCase())}</div>
          ${S.seo && S.seo.description ? `<p class="fdesc">${esc(S.seo.description)}</p>` : ''}
          <ul class="fcontact">${contact}</ul>
          ${Z.ui.socialIcons(S)}</div>
        <div><h3>Customer support</h3><ul>${SITE.footerSupportLinks.map(li).join('')}</ul></div>
        <div><h3>Shop</h3><ul><li><a href="/shop">All toys</a></li>${CATS.slice(0, SITE.footerShopCount).map((c) => `<li><a href="/c/${esc(c.slug)}">${esc(c.name)}</a></li>`).join('')}<li><a href="/shop?type=sale">Sale</a></li></ul></div>
        <div><h3>Useful links</h3><ul>${SITE.footerUsefulLinks.map(li).join('')}</ul></div>
      </div>
      <div class="wrap copy"><span>© ${new Date().getFullYear()} ${esc(S.storeName)} · ${esc(Z.R.host())}. All rights reserved.</span>${Z.ui.payIcons()}</div>
    </footer>
    <a class="wa" href="${esc(waLink(SITE.floatingWhatsappMessage))}" target="_blank" rel="noopener" aria-label="Questions? Chat with us on WhatsApp" title="Questions? Chat with us on WhatsApp">${ICON.wa}</a>`;
  };

  // Newsletter form: checks the email, sends it to the server (POST /api/newsletter) and shows the result.
  Z.ui.bindFooter = function bindFooter() {
    document.querySelectorAll('[data-open-cart]').forEach((b) => b.addEventListener('click', Z.openCart));
    const f = $('#newsForm'); if (!f) return;
    const msg = $('#newsMsg'); const btn = $('#newsBtn'); const input = $('#newsEmail');
    const show = (text, ok) => { msg.textContent = text; msg.className = 'news-msg ' + (ok ? 'ok' : 'err'); };
    let busy = false; let lastSent = '';
    input.addEventListener('input', () => { if (msg.classList.contains('err')) { msg.textContent = ''; msg.className = 'news-msg'; input.removeAttribute('aria-invalid'); } });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const email = input.value.trim().toLowerCase();
      if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(email)) { input.setAttribute('aria-invalid', 'true'); input.focus(); return show('Please enter a valid email address, like name@example.com.'); }
      if (email === lastSent) return show('You are already subscribed with this email. Thank you!', true);
      busy = true; btn.disabled = true; btn.textContent = 'Subscribing…';
      try {
        const r = await api('/newsletter', { method: 'POST', body: { email, website: f.website.value } });
        lastSent = email; input.value = '';
        show(r.already ? 'You are already on our list. Thank you!' : 'Thank you for subscribing! You will hear about new toys and offers first.', true);
      } catch (err) { show(err.message || 'Sorry, something went wrong. Please try again.'); }
      busy = false; btn.disabled = false; btn.textContent = window.ZK_SITE.newsletter.button;
    });
  };
})(window.ZKS);
