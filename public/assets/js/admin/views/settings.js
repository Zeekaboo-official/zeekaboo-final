/* Zeekaboo admin panel – Settings: store details, home page slides (banners), search engines, payments, delivery and cities. */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, pager, loadCats, qsHash } = K;
  const route = () => K.route();

  // ---------- settings ----------
  async function settings() {
    const d = await api('/settings'); const s = d.settings;
    const slideEd = (x, i) => `<div class="slide-ed" data-slide="${i}"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>Slide ${i + 1}</b><span style="display:flex;gap:4px"><button class="btn ghost sm" type="button" data-sup aria-label="Move up">↑</button><button class="btn ghost sm" type="button" data-sdown aria-label="Move down">↓</button><button class="btn danger sm" type="button" data-sdel>Remove</button></span></div>
      <div class="row"><div class="f"><label>Colour</label><select data-k="theme">${opts([['aqua', 'Aqua'], ['pink', 'Pink'], ['gold', 'Golden'], ['lav', 'Lavender']], x.theme)}</select></div>
        <div class="f"><label>Picture</label><select data-k="art">${opts([['mascot', 'Mascot & toys'], ['sale', 'Sale toys'], ['gift', 'Gift'], ['store', 'Store']], x.art)}</select></div>
        <div class="f"><label>Small label</label><input data-k="tag" maxlength="40" value="${esc(x.tag)}"></div></div>
      <div class="row"><div class="f"><label>Heading</label><input data-k="title" maxlength="40" value="${esc(x.title)}"></div><div class="f"><label>Coloured words</label><input data-k="highlight" maxlength="40" value="${esc(x.highlight)}"></div></div>
      <div class="f"><label>Text</label><input data-k="text" maxlength="200" value="${esc(x.text)}"></div>
      <div class="row"><div class="f"><label>Button</label><input data-k="button" maxlength="30" value="${esc(x.button)}"></div><div class="f"><label>Button link</label><input data-k="link" maxlength="200" value="${esc(x.link)}" placeholder="/shop"></div><div class="f"><label>Round sticker</label><input data-k="sticker" maxlength="30" value="${esc(x.sticker)}"></div></div>
      <div class="f"><label>Photo instead of cartoons (optional)</label><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input data-k="image" value="${esc(x.image || '')}" placeholder="Upload a cut-out PNG" style="flex:1"><label class="btn ghost sm">Upload<input type="file" accept="image/*" data-up hidden></label></div></div></div>`;
    main().innerHTML = top('Settings') + `<form id="sf"><div class="grid2"><div>
      <div class="card"><h2 style="margin-bottom:10px">Store</h2>
        <div class="row"><div class="f"><label for="s1">Store name</label><input id="s1" name="storeName" value="${esc(s.storeName)}"></div><div class="f"><label for="s2">Tagline</label><input id="s2" name="tagline" value="${esc(s.tagline)}"></div></div>
        <div class="row"><div class="f"><label for="s3">WhatsApp number</label><input id="s3" name="whatsapp" value="${esc(s.whatsapp)}" placeholder="0300 1234567"><span class="hint">Used by every WhatsApp button.</span></div><div class="f"><label for="s4">Phone (shown on site)</label><input id="s4" name="phone" value="${esc(s.phone)}"></div><div class="f"><label for="s5">Email</label><input id="s5" name="email" value="${esc(s.email)}"></div></div>
        <div class="f"><label for="s6">Store address</label><input id="s6" name="address" value="${esc(s.address)}"></div>
        <div class="row"><div class="f"><label for="s7">Google Maps search</label><input id="s7" name="mapsQuery" value="${esc(s.mapsQuery)}"></div><div class="f"><label for="s8">Opening hours</label><input id="s8" name="hours" value="${esc(s.hours)}" placeholder="Every day 12pm – 11pm"></div></div>
        <div class="row"><div class="f"><label for="s9">Instagram link</label><input id="s9" name="instagram" value="${esc(s.social.instagram)}" placeholder="https://instagram.com/zeekaboo.pk"></div><div class="f"><label for="s10">Facebook link</label><input id="s10" name="facebook" value="${esc(s.social.facebook)}"></div><div class="f"><label for="s11">TikTok link</label><input id="s11" name="tiktok" value="${esc(s.social.tiktok)}"></div></div>
        <div class="f"><label for="s12">Top bar messages (one per line)</label><textarea id="s12" name="announcements" style="min-height:120px">${esc(s.announcements.join('\n'))}</textarea></div></div>
      <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h2>Home page slides</h2><button class="btn ghost sm" type="button" id="addSlide">+ Add slide</button></div><div id="slides">${s.slides.map(slideEd).join('')}</div></div>
      <div class="card"><h2 style="margin-bottom:10px">Search engines</h2><div class="f"><label for="s13">Page title</label><input id="s13" name="seoTitle" maxlength="70" value="${esc(s.seo.title)}"></div><div class="f"><label for="s14">Description</label><textarea id="s14" name="seoDescription" maxlength="170" style="min-height:70px">${esc(s.seo.description)}</textarea></div></div>
    </div><div>
      <div class="card"><h2 style="margin-bottom:10px">Payments</h2>
        ${d.payfastConfigured ? `<div class="msg ok">PayFast is connected (${esc(d.payfastMode)} mode).</div>` : '<div class="msg warn">PayFast is not connected yet. Add PAYFAST_MERCHANT_ID and PAYFAST_SECURED_KEY to the server environment (see docs/PAYMENT_GATEWAYS.md) to accept cards, JazzCash and Easypaisa.</div>'}
        <div class="checks" style="flex-direction:column;align-items:stretch"><label><input type="checkbox" name="pcod"${s.payments.cod ? ' checked' : ''}> Cash on Delivery</label><label><input type="checkbox" name="ppayfast"${s.payments.payfast ? ' checked' : ''}> Card / JazzCash / Easypaisa via PayFast</label><label><input type="checkbox" name="pbank"${s.payments.bank ? ' checked' : ''}> Bank / wallet transfer</label></div>
        <div class="f" style="margin-top:12px"><label for="s15">Accounts for bank / wallet transfer</label><textarea id="s15" name="bankAccounts" placeholder="Meezan Bank – Zeekaboo – 0123 4567890123&#10;IBAN: PK00 MEZN 0000 0000 0000 0000&#10;JazzCash: 0300 1234567 (Name)&#10;Easypaisa: 0345 1234567 (Name)">${esc(s.bankAccounts)}</textarea><span class="hint">Shown to customers who choose transfer. Leave empty to hide that option.</span></div></div>
      <div class="card"><h2 style="margin-bottom:10px">Delivery</h2>
        <div class="row"><div class="f"><label for="d1">Karachi fee (Rs)</label><input id="d1" name="karachiFee" type="number" min="0" value="${s.delivery.karachiFee}"></div><div class="f"><label for="d2">Other cities fee (Rs)</label><input id="d2" name="otherFee" type="number" min="0" value="${s.delivery.otherFee}"></div></div>
        <div class="f"><label for="d3">Free delivery over (Rs)</label><input id="d3" name="freeOver" type="number" min="0" value="${s.delivery.freeOver}"><span class="hint">0 = never free</span></div>
        <div class="row"><div class="f"><label for="d4">Karachi time</label><input id="d4" name="karachiDays" value="${esc(s.delivery.karachiDays)}"></div><div class="f"><label for="d5">Other cities time</label><input id="d5" name="otherDays" value="${esc(s.delivery.otherDays)}"></div></div>
        <div class="f"><label for="d6">Cities in checkout (one per line)</label><textarea id="d6" name="cities">${esc(s.cities.join('\n'))}</textarea></div>
        <div class="f"><label for="d7">Low stock warning at</label><input id="d7" name="lowStockAlert" type="number" min="0" value="${s.lowStockAlert}"></div></div>
      <div class="card"><h2 style="margin-bottom:6px">Server</h2><dl class="kv"><dt>Order emails</dt><dd>${d.emailConfigured ? 'On' : 'Off (add SMTP settings)'}</dd><dt>Photo storage</dt><dd>${esc({ database: 'PostgreSQL database', r2: 'Cloudflare R2 bucket', local: 'Server folder (uploads)' }[d.storage] || d.storage)}</dd><dt>WhatsApp messages</dt><dd>${d.whatsappConfigured ? 'On' : 'Off (optional – see docs)'}</dd></dl></div>
      <div class="card" style="position:sticky;bottom:12px"><button class="btn pink" type="submit" style="width:100%;min-height:46px">Save settings</button></div>
    </div></div></form>`;
    let slides = s.slides.map((x) => ({ ...x }));
    const readSlides = () => { $$('[data-slide]').forEach((el, i) => { $$('[data-k]', el).forEach((inp) => { slides[i][inp.dataset.k] = inp.value; }); }); };
    const drawSlides = () => { $('#slides').innerHTML = slides.map(slideEd).join(''); };
    $('#addSlide').addEventListener('click', () => { readSlides(); if (slides.length >= 6) return toast('Up to 6 slides', true); slides.push({ theme: 'aqua', art: 'mascot', tag: '', title: 'New', highlight: 'slide', text: '', button: 'Shop now', link: '/shop', sticker: '', image: '' }); drawSlides(); });
    $('#slides').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; readSlides(); const i = +b.closest('[data-slide]').dataset.slide;
      if (b.hasAttribute('data-sdel')) slides.splice(i, 1);
      if (b.hasAttribute('data-sup') && i > 0) [slides[i - 1], slides[i]] = [slides[i], slides[i - 1]];
      if (b.hasAttribute('data-sdown') && i < slides.length - 1) [slides[i + 1], slides[i]] = [slides[i], slides[i + 1]];
      drawSlides();
    });
    $('#slides').addEventListener('change', async (e) => {
      if (!e.target.hasAttribute('data-up') || !e.target.files[0]) return;
      const fd = new FormData(); fd.append('image', e.target.files[0]);
      try { const r = await api('/uploads/banner', { method: 'POST', body: fd }); e.target.closest('.f').querySelector('[data-k=image]').value = r.url; toast('Photo uploaded. Save settings to use it.'); } catch (err) { fail(err); }
    });
    $('#sf').addEventListener('submit', async (e) => {
      e.preventDefault(); readSlides(); const f = e.target; const b = $('button[type=submit]', f); b.disabled = true;
      const body = { storeName: f.storeName.value, tagline: f.tagline.value, whatsapp: f.whatsapp.value, phone: f.phone.value, email: f.email.value, address: f.address.value, mapsQuery: f.mapsQuery.value, hours: f.hours.value,
        social: { instagram: f.instagram.value, facebook: f.facebook.value, tiktok: f.tiktok.value }, announcements: f.announcements.value,
        payments: { cod: f.pcod.checked, payfast: f.ppayfast.checked, bank: f.pbank.checked }, bankAccounts: f.bankAccounts.value,
        delivery: { karachiFee: f.karachiFee.value, otherFee: f.otherFee.value, freeOver: f.freeOver.value, karachiDays: f.karachiDays.value, otherDays: f.otherDays.value },
        cities: f.cities.value, slides, seo: { title: f.seoTitle.value, description: f.seoDescription.value }, lowStockAlert: f.lowStockAlert.value };
      if (!body.payments.cod && !body.payments.payfast && !(body.payments.bank && body.bankAccounts.trim())) { b.disabled = false; return toast('Turn on at least one payment method', true); }
      try { await api('/settings', { method: 'PUT', body }); toast('Settings saved. The store updates within a few seconds.'); } catch (err) { fail(err); }
      b.disabled = false;
    });
  }

  Object.assign(K.views, { settings });
})(window.ZKA);
