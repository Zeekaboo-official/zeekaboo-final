/* Zeekaboo store – information pages (shipping, returns, privacy, terms, contact, about and any page added in the admin panel).
   The text comes from assets/js/data/pages.js (or from the admin panel → Pages). */
(function (Z) {
  'use strict';
  const { esc, api } = Z;

  async function textPage(slug, routeData) {
    const S = Z.S;
    const pg = routeData.page && routeData.page.slug === slug ? routeData.page : await api('/pages/' + encodeURIComponent(slug));
    Z.setTitle(pg.title);
    const body = pg.body.split(/\n{2,}/).map((p) => `<p>${esc(p.trim())}</p>`).join('');
    // The contact page also shows directions, WhatsApp and the store details
    const extra = slug === 'contact' ? `<div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px"><a class="btn teal" href="${esc(Z.mapsLink)}" target="_blank" rel="noopener">Get directions</a><a class="btn pink" href="${esc(Z.waLink('Hi Zeekaboo!'))}" target="_blank" rel="noopener">Chat on WhatsApp</a></div>
      <dl class="kv" style="margin-top:22px"><dt>Address</dt><dd>${esc(S.address)}</dd>${S.hours ? `<dt>Hours</dt><dd>${esc(S.hours)}</dd>` : ''}${S.phone ? `<dt>Phone</dt><dd><a href="tel:${esc(S.phone.replace(/\s/g, ''))}">${esc(S.phone)}</a></dd>` : ''}${S.email ? `<dt>Email</dt><dd><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></dd>` : ''}</dl>` : '';
    Z.app.innerHTML = `<div class="wrap" style="padding-block:clamp(24px,4vw,48px) clamp(40px,5vw,72px)"><div class="crumbs"><a href="/">Home</a> / ${esc(pg.title)}</div>
      <div class="sechead" style="margin-bottom:20px"><h1 style="font-size:clamp(32px,4vw,48px)">${esc(pg.title)}</h1></div><div class="prose">${body}${extra}</div></div>`;
  }

  Z.textPage = textPage;
})(window.ZKS);
