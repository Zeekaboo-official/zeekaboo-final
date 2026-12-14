/* Component: footer area – WhatsApp band, footer columns, copyright line and the floating WhatsApp button.
   Links and texts: site-config.js (whatsappBand, footerHelpLinks…). Address, hours, phone, social links: Admin → Settings.
   Style: assets/css/store/footer.css */
(function (Z) {
  'use strict';
  const { esc, ICON, waLink } = Z;
  Z.ui = Z.ui || {};

  Z.ui.whatsappBand = function whatsappBand() {
    const w = window.ZK_SITE.whatsappBand;
    return `<section class="join cband"><div class="wrap"><div><h2>${esc(w.title)}</h2><p>${esc(w.text)}</p></div>
      <a class="btn" href="${esc(waLink(w.message))}" target="_blank" rel="noopener">${esc(w.button)}</a></div></section>`;
  };

  Z.ui.footer = function footer(S, CATS, LOGO) {
    const SITE = window.ZK_SITE;
    const soc = S.social || {};
    const socLinks = [['Instagram', soc.instagram], ['Facebook', soc.facebook], ['TikTok', soc.tiktok]].filter((x) => x[1]);
    const li = (l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`;
    return `
    <footer class="cband"><div class="wrap fg">
      <div><a class="flogo" href="/" aria-label="${esc(S.storeName)} home">${LOGO}</a><div class="tag">${esc((S.tagline || '').toUpperCase())}</div>
        <p style="color:var(--soft);margin:12px 0 0">${esc(S.address)}${S.hours ? '<br>' + esc(S.hours) : ''}${S.phone ? '<br>' + esc(S.phone) : ''}</p></div>
      <div><h3>Shop</h3><ul>${CATS.slice(0, SITE.footerShopCount).map((c) => `<li><a href="/c/${esc(c.slug)}">${esc(c.name)}</a></li>`).join('')}<li><a href="/shop?sale=1">Sale</a></li></ul></div>
      <div><h3>Help</h3><ul>${SITE.footerHelpLinks.map(li).join('')}</ul></div>
      <div><h3>Follow us</h3><ul>${socLinks.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${n}</a></li>`).join('')}<li><a href="${esc(waLink('Hi Zeekaboo!'))}" target="_blank" rel="noopener">WhatsApp</a></li>${SITE.footerFollowExtraLinks.map(li).join('')}</ul></div>
    </div><div class="wrap copy">© ${new Date().getFullYear()} ${esc(S.storeName)} · ${esc(Z.R.host())} · ${esc(S.address)}</div></footer>
    <a class="wa" href="${esc(waLink(SITE.floatingWhatsappMessage))}" target="_blank" rel="noopener" aria-label="Order on WhatsApp">${ICON.wa}</a>`;
  };
})(window.ZKS);
