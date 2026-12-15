/* Zeekaboo store – information pages (shipping, returns, privacy, terms, contact, about and any page added in the admin panel).
   The text comes from assets/js/data/pages.js (or from the admin panel → Pages). */
(function (Z) {
  'use strict';
  const { $, esc, api } = Z;

  async function textPage(slug, routeData) {
    const S = Z.S;
    const pg = routeData.page && routeData.page.slug === slug ? routeData.page : await api('/pages/' + encodeURIComponent(slug));
    Z.setTitle(pg.title);
    if (slug === 'contact') return contactPage(S, pg);
    const body = pg.body.split(/\n{2,}/).map((p) => `<p>${esc(p.trim())}</p>`).join('');
    Z.app.innerHTML = `<section class="band cband ipage" style="--bandc:#F7F3FD;padding-top:0"><div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">›</span><span aria-current="page">${esc(pg.title)}</span></nav>
      <div class="ipage-box"><h1>${esc(pg.title)}</h1><div class="prose">${body}</div></div></div></section>`;
  }

  // Contact us: contact cards (phone, WhatsApp, email, store), the "Send us a message" form and the store location.
  // Everything shown comes from Admin → Settings; a card is left out when its detail is empty.
  // The form is saved by the server (POST /api/contact) and appears in Admin → Customers → Messages.
  function contactPage(S, pg) {
    const ic = (d) => `<span class="cic" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
    const waShow = S.whatsapp ? '+' + S.whatsapp.replace(/^(\d{2})(\d{3})(\d+)$/, '$1 $2 $3') : '';
    const cards = [
      S.phone ? `<div class="ccard">${ic('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>')}<div><h2>Call us</h2><a href="tel:${esc(S.phone.replace(/[^\d+]/g, ''))}">${esc(S.phone)}</a>${S.hours ? `<p>${esc(S.hours)}</p>` : ''}</div></div>` : '',
      S.whatsapp ? `<div class="ccard">${ic('<path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5"/>')}<div><h2>WhatsApp</h2><a href="${esc(Z.waLink('Hi Zeekaboo! I have a question.'))}" target="_blank" rel="noopener">${esc(waShow)}</a><p>Questions, orders and gift ideas.</p></div></div>` : '',
      S.email ? `<div class="ccard">${ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>')}<div><h2>Email</h2><a href="mailto:${esc(S.email)}">${esc(S.email)}</a><p>We reply as soon as we can.</p></div></div>` : '',
    ].join('');
    Z.app.innerHTML = `<section class="band cband ipage" style="--bandc:#F7F3FD;padding-top:0"><div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">›</span><span aria-current="page">${esc(pg.title)}</span></nav>
      <div class="chead"><h1>${esc(pg.title)}</h1><p>Questions about a toy, an order or a gift? Call, WhatsApp or email us, or send a message below. We are happy to help.</p></div>
      <div class="cgrid">
        <div class="ccol">${cards}
          ${S.address ? `<div class="ccard cstore">${ic('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')}<div><h2>Visit our store</h2><p class="caddr">${esc(S.address)}</p>${S.hours ? `<p>Open: ${esc(S.hours)}</p>` : ''}<a class="btn teal sm" href="${esc(Z.mapsLink)}" target="_blank" rel="noopener">Get directions</a></div></div>` : ''}
        </div>
        <form class="cform" id="cForm" novalidate>
          <h2>Send us a message</h2>
          <p class="muted">Fields marked * are required.</p>
          <div class="row2"><div class="f"><label for="ctName">Full name *</label><input id="ctName" name="name" autocomplete="name" maxlength="120" required></div>
            <div class="f"><label for="ctEmail">Email address *</label><input id="ctEmail" name="email" type="email" autocomplete="email" inputmode="email" maxlength="190" required></div></div>
          <div class="row2"><div class="f"><label for="ctPhone">Phone number</label><input id="ctPhone" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="30" placeholder="03xx xxxxxxx"></div>
            <div class="f"><label for="ctSubject">Subject *</label><input id="ctSubject" name="subject" maxlength="150" required></div></div>
          <div class="f"><label for="ctMsg">Message *</label><textarea id="ctMsg" name="message" rows="6" maxlength="4000" required></textarea></div>
          <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
          <p class="cmsg" id="cMsg" role="status" aria-live="polite"></p>
          <button class="btn pink" type="submit" id="cBtn">Send message</button>
        </form>
      </div></div></section>`;

    const f = $('#cForm'); const msg = $('#cMsg'); const btn = $('#cBtn');
    const FIELDS = { name: 'ctName', email: 'ctEmail', phone: 'ctPhone', subject: 'ctSubject', message: 'ctMsg' };
    const show = (t, ok) => { msg.textContent = t; msg.className = 'cmsg ' + (ok ? 'ok' : 'err'); };
    const mark = (errs) => Object.entries(FIELDS).forEach(([k, id]) => {
      const el = $('#' + id); const old = el.parentElement.querySelector('.ferr'); if (old) old.remove();
      if (errs[k]) { el.setAttribute('aria-invalid', 'true'); el.insertAdjacentHTML('afterend', `<span class="ferr">${esc(errs[k])}</span>`); } else el.removeAttribute('aria-invalid');
    });
    const check = (v) => {
      const e = {};
      if (v.name.length < 2) e.name = 'Please enter your full name.';
      if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v.email)) e.email = 'Please enter a valid email address.';
      if (v.phone && !/^[+\d][\d\s-]{6,19}$/.test(v.phone)) e.phone = 'Please enter a valid phone number, or leave it empty.';
      if (v.subject.length < 3) e.subject = 'Please enter a subject.';
      if (v.message.length < 10) e.message = 'Please write a message of at least 10 characters.';
      return e;
    };
    let busy = false;
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); if (busy) return;
      const v = { name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), subject: f.subject.value.trim(), message: f.message.value.trim(), website: f.website.value };
      const errs = check(v); mark(errs);
      if (Object.keys(errs).length) { show('Please check the highlighted fields.'); $('#' + FIELDS[Object.keys(errs)[0]]).focus(); return; }
      busy = true; btn.disabled = true; btn.textContent = 'Sending…';
      try {
        await api('/contact', { method: 'POST', body: v });
        f.reset(); show(`Thank you, ${v.name.split(' ')[0]}! Your message has been sent. We will reply to ${v.email} soon.`, true);
      } catch (err) { if (err.fields) mark(err.fields); show(err.message || 'Sorry, your message could not be sent. Please try again or WhatsApp us.'); }
      busy = false; btn.disabled = false; btn.textContent = 'Send message';
    });
  }

  Z.textPage = textPage;
})(window.ZKS);
