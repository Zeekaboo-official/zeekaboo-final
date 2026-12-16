/* Home page section: "What our customers say" – a slider of review cards. Each card: the toy's photo (when the
   owner linked the review to a product), stars (only when the customer gave a rating), date, title, review text,
   customer name with a "Verified purchase" tick (only when the review is linked to a real, not cancelled order) and
   the toy's name. The average ("4.8 / 5 from 12 reviews") is worked out from the real published ratings and only
   shown when at least 3 reviews have stars. Reviews: Admin → Customers → Reviews.
   Below the slider: "Share your feedback" form. What customers send there is saved but NOT shown until the owner
   checks and publishes it in Admin → Customers → Reviews.
   17 Dec: while there are no published reviews yet, the slider shows 10 SAMPLE reviews (SAMPLES below) so the owner
   can see how the section looks. They are clearly marked: a "Sample review" label on every card and a note under the
   heading; no "verified" tick and no average rating. As soon as one real review is published, only real reviews are
   shown. To hide the samples earlier: set sampleReviews: false in assets/js/site-config.js.
   Style: assets/css/store/premium.css (.reviews, .rev …) */
(function (Z) {
  'use strict';
  const { $, esc } = Z;
  Z.homeSections = Z.homeSections || {};
  const STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L10 14.9l-5.3 2.7 1-5.8L1.5 7.7l5.9-.9z"/></svg>';
  const stars = (n) => `<span class="stars" role="img" aria-label="${n} out of 5 stars">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
  const day = (s) => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const TICK = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#0E7F79"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';


  // Sample reviews (see the note at the top). Each one is linked to a real toy from the shop when there is one.
  const SAMPLES = [
    { name: 'Ayesha', place: 'Karachi', rating: 5, title: 'My daughter loves it', text: 'Good quality and bright colours. It arrived well packed and she has played with it every day since.' },
    { name: 'Bilal', place: 'Lahore', rating: 5, title: 'Great gift', text: 'Bought it for my nephew\'s birthday. Easy to order and it looked exactly like the pictures.' },
    { name: 'Sana', place: 'Islamabad', rating: 4, title: 'Nice and sturdy', text: 'Well made and safe for small hands. Delivery took a few days to our city, which was fine.' },
    { name: 'Usman', place: 'Karachi', rating: 5, title: 'Kids are busy for hours', text: 'Keeps both of my children busy and away from screens. Very happy with this toy.' },
    { name: 'Hira', place: 'Faisalabad', rating: 5, title: 'Lovely packaging', text: 'The toy came in a neat box, perfect for gifting. Will order again for Eid.' },
    { name: 'Fahad', place: 'Rawalpindi', rating: 4, title: 'Good value', text: 'Good quality for the price. My son learnt the colours and shapes while playing.' },
    { name: 'Maryam', place: 'Karachi', rating: 5, title: 'Fast delivery', text: 'Ordered in the morning and it reached us the next day. The toy is soft and cute.' },
    { name: 'Hamza', place: 'Multan', rating: 5, title: 'Exactly as shown', text: 'Same as the photos on the website. Checkout was simple and the team answered my question quickly.' },
    { name: 'Zainab', place: 'Peshawar', rating: 4, title: 'Fun for the family', text: 'We play with it together in the evenings. Instructions were clear and easy to follow.' },
    { name: 'Ali', place: 'Hyderabad', rating: 5, title: 'Will buy again', text: 'Smooth ordering and nice quality. My twins love it and already asked for another one.' },
  ];
  function sampleList(d) {
    const h = d.home || {}; const seen = new Set(); const prods = [];
    [h.all, h.fresh, h.featured, h.best, h.recent].forEach((L) => (L || []).forEach((p) => { if (p && p.slug && !seen.has(p.slug)) { seen.add(p.slug); prods.push(p); } }));
    const withPic = prods.filter((p) => p.images && p.images[0]).concat(prods.filter((p) => !(p.images && p.images[0])));
    const today = new Date();
    return SAMPLES.map((r, i) => {
      const p = withPic.length ? withPic[i % withPic.length] : null;
      const dt = new Date(today.getTime() - (3 + i * 6) * 86400000);
      return { ...r, sample: true, review_date: dt.toISOString().slice(0, 10), product_slug: p ? p.slug : '', product_name: p ? p.name : '', product_image: p && p.images && p.images[0] ? (p.images[0].small || p.images[0].url || '') : '' };
    });
  }

  const FORM = `<form class="rev-form" id="revForm" novalidate hidden>
      <h3>Share your feedback</h3>
      <p class="muted">Bought from Zeekaboo? Tell other parents what you think. Reviews appear after we check them.</p>
      <fieldset class="rf-stars"><legend>Your rating *</legend>${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="rfs${n}" value="${n}"><label for="rfs${n}" title="${n} star${n > 1 ? 's' : ''}">${STAR}<span class="sr">${n} star${n > 1 ? 's' : ''}</span></label>`).join('')}</fieldset>
      <div class="rf-row"><div class="f"><label for="rfName">Your name *</label><input id="rfName" name="name" maxlength="80" autocomplete="name" required></div>
        <div class="f"><label for="rfPlace">City</label><input id="rfPlace" name="place" maxlength="80" autocomplete="address-level2"></div></div>
      <div class="f"><label for="rfTitle">Title</label><input id="rfTitle" name="title" maxlength="100" placeholder="e.g. My daughter loves it"></div>
      <div class="f"><label for="rfText">Your review *</label><textarea id="rfText" name="text" maxlength="600" rows="4" required></textarea></div>
      <div class="f"><label for="rfOrder">Order number (optional)</label><input id="rfOrder" name="order_number" maxlength="40" placeholder="ZK-…"><span class="hint">Helps us mark your review as a verified purchase.</span></div>
      <input type="text" name="website" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">
      <div class="rf-actions"><button class="btn pink" type="submit" id="rfBtn">Send review</button><p class="rf-msg" id="rfMsg" role="status"></p></div>
    </form>`;

  Z.homeSections.reviews = (d) => {
    let list = d.BOOT.reviews || [];
    const sample = !list.length && (window.ZK_SITE || {}).sampleReviews !== false;
    if (sample) list = sampleList(d);
    if (!list.length) {
      return `<section class="band reviews" aria-labelledby="revH"><div class="wrap">
        <div class="sechead"><div><span class="kicker">Customer reviews</span><h2 id="revH">What our customers say</h2>
          <p>We are new online – be one of the first families to share your experience with Zeekaboo.</p></div>
          <button class="btn pink" type="button" id="revWrite" aria-controls="revForm" aria-expanded="false">Write a review</button></div>
        ${FORM}</div></section>`;
    }
    const sum = d.BOOT.reviewSummary;
    const ARR = (p) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
    const initials = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    return `<section class="band reviews" aria-labelledby="revH"><div class="wrap">
      <div class="sechead"><div><span class="kicker">Customer reviews</span><h2 id="revH">What our customers say</h2>
        ${sample ? '<p class="rev-note"><b>Sample reviews</b> – shown to preview this section. They are not from real customers; real reviews will appear here once they are published.</p>' : sum ? `<p class="rev-sum">${stars(Math.round(sum.average))}<b>${sum.average.toFixed(1)}/5</b> based on ${sum.count} ${sum.count === 1 ? 'review' : 'reviews'}</p>` : '<p>Messages from families who shopped with us.</p>'}</div>
        <div class="rev-tools"><button class="btn ghost sm" type="button" id="revWrite" aria-controls="revForm" aria-expanded="false">Write a review</button>${list.length > 1 ? `<div class="rev-nav"><button class="rbtn" type="button" id="revPrev" aria-label="Previous reviews">${ARR('M15 5l-7 7 7 7')}</button><button class="rbtn" type="button" id="revNext" aria-label="More reviews">${ARR('M9 5l7 7-7 7')}</button></div>` : ''}</div></div>
      <div class="revs"><div class="rev-track" id="revTrack" tabindex="0" aria-label="${sample ? 'Sample reviews' : 'Customer reviews'}">${list.map((r) => {
        const link = r.product_slug ? '/p/' + esc(r.product_slug) : '';
        // every card has the same picture area: the toy's photo, or (no photo) a soft brand panel with a quote mark
        return `<figure class="rev${r.product_image ? ' has-pic' : ''}${r.sample ? ' is-sample' : ''}">${r.sample ? '<span class="rev-sample">Sample review</span>' : ''}
        ${r.product_image ? `<a class="rev-pic" href="${link}" tabindex="-1" aria-hidden="true"><img src="${esc(r.product_image)}" alt="" loading="lazy" decoding="async"></a>` : `<div class="rev-pic rev-nopic" aria-hidden="true"><svg width="54" height="54" viewBox="0 0 24 24"><path d="M7.2 17.5c-2 0-3.4-1.6-3.4-3.8 0-3.3 2.2-6.4 5.6-7.9l.8 1.3C8 8.2 6.9 9.7 6.8 11.2c.3-.1.6-.1.9-.1 1.8 0 3.1 1.3 3.1 3.1s-1.5 3.3-3.6 3.3zm9.5 0c-2 0-3.4-1.6-3.4-3.8 0-3.3 2.2-6.4 5.6-7.9l.8 1.3c-2.2 1.1-3.3 2.6-3.4 4.1.3-.1.6-.1.9-.1 1.8 0 3.1 1.3 3.1 3.1s-1.5 3.3-3.6 3.3z" fill="currentColor"/></svg></div>`}
        <div class="rev-body">
          <div class="rev-top">${r.rating ? stars(r.rating) : '<span></span>'}${r.review_date ? `<time datetime="${esc(r.review_date)}">${esc(day(r.review_date))}</time>` : ''}</div>
          ${r.title ? `<h3>${esc(r.title)}</h3>` : ''}
          <blockquote>${esc(r.text)}</blockquote>
          <figcaption><span class="av" aria-hidden="true">${esc(initials(r.name))}</span><span><b>${esc(r.name)}${r.verified && !r.sample ? `<span class="ver" title="Verified purchase">${TICK}<span class="sr">Verified purchase</span></span>` : ''}</b>${r.place ? `<small>${esc(r.place)}</small>` : ''}</span></figcaption>
          ${r.product_name ? `<a class="rev-prod" href="${link}">${esc(r.product_name)}</a>` : ''}
        </div></figure>`; }).join('')}</div></div>
      ${FORM}
    </div></section>`;
  };
  Z.homeSections.reviews.after = () => {
    bindForm();
    const t = $('#revTrack'); const p = $('#revPrev'); const n = $('#revNext'); if (!t || !p) return;
    const step = () => { const c = t.querySelector('.rev'); return c ? c.getBoundingClientRect().width + 18 : t.clientWidth; };
    const upd = () => { p.disabled = false; n.disabled = false; };
    // Automatic sliding: one card every 5 seconds, back to the first card after the last one. It waits while the mouse
    // is over the reviews or the keyboard is inside them, and for 8 seconds after a swipe, tap or arrow click.
    // Nothing moves for visitors who asked their device for less motion.
    const sec = t.closest('.reviews');
    let holdUntil = 0; let hovering = false; let inside = false;
    const hold = (ms = 8000) => { holdUntil = Date.now() + ms; };
    const atEnd = () => t.scrollLeft + t.clientWidth >= t.scrollWidth - 4;
    // 17 Dec: the arrows go round (→ on the last card goes back to the first, ← on the first goes to the last)
    p.addEventListener('click', () => { hold(); if (t.scrollLeft < 4) t.scrollTo({ left: t.scrollWidth, behavior: 'smooth' }); else t.scrollBy({ left: -step(), behavior: 'smooth' }); });
    n.addEventListener('click', () => { hold(); if (atEnd()) t.scrollTo({ left: 0, behavior: 'smooth' }); else t.scrollBy({ left: step(), behavior: 'smooth' }); });
    ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => t.addEventListener(ev, () => hold(), { passive: true }));
    sec.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
    sec.addEventListener('pointerleave', () => { hovering = false; });
    sec.addEventListener('focusin', (e) => { inside = e.target.matches(':focus-visible'); }); // keyboard focus only (a clicked arrow keeps the focus) sec.addEventListener('focusout', () => { inside = false; });
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) {
      const timer = setInterval(() => {
        if (!document.body.contains(t)) return clearInterval(timer);
        if (hovering || inside || document.hidden || Date.now() < holdUntil || t.scrollWidth <= t.clientWidth + 4) return;
        t.scrollTo({ left: atEnd() ? 0 : t.scrollLeft + step(), behavior: 'smooth' });
      }, 5000);
    }
    t.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  };

  function bindForm() {
    const f = $('#revForm'); const w = $('#revWrite'); if (!f || !w) return;
    w.addEventListener('click', () => { f.hidden = !f.hidden; w.setAttribute('aria-expanded', String(!f.hidden)); if (!f.hidden) f.querySelector('input[name=rating]').focus(); });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = $('#rfMsg'); const btn = $('#rfBtn');
      const v = Object.fromEntries(new FormData(f));
      msg.className = 'rf-msg err';
      if (!v.rating) { msg.textContent = 'Please choose 1 to 5 stars.'; return; }
      if ((v.name || '').trim().length < 2) { msg.textContent = 'Please enter your name.'; f.name.focus(); return; }
      if ((v.text || '').trim().length < 5) { msg.textContent = 'Please write a few words about your experience.'; f.text.focus(); return; }
      btn.disabled = true; btn.textContent = 'Sending…'; msg.textContent = '';
      try {
        await Z.api('/reviews', { method: 'POST', body: v });
        f.reset(); msg.className = 'rf-msg ok';
        msg.textContent = 'Thank you! Your review was sent. It will appear here after we have checked it.';
      } catch (err) { msg.textContent = err.message || 'Sorry, your review could not be sent. Please try again.'; }
      btn.disabled = false; btn.textContent = 'Send review';
    });
  }
})(window.ZKS);
