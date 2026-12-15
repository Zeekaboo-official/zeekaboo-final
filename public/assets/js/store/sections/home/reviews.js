/* Home page section: "What our customers say" – reviews the shop owner added in Admin → Customers → Reviews
   (only real reviews from customers). Hidden while there are none. Stars only when the customer gave a rating.
   More than 3 reviews: a row you can scroll with the arrows (or swipe). Style: assets/css/store/premium.css (.rev …) */
(function (Z) {
  'use strict';
  const { $, esc } = Z;
  Z.homeSections = Z.homeSections || {};
  Z.homeSections.reviews = (d) => {
    const list = d.BOOT.reviews || [];
    if (!list.length) return '';
    const ARR = (p) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2A1650" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
    const initials = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    return `<section class="band cband reviews" aria-labelledby="revH"><div class="wrap">
      <div class="sechead"><div><h2 id="revH">What our customers say</h2><p>Messages from families who shopped with us.</p></div>
        ${list.length > 3 ? `<div class="rev-nav"><button type="button" id="revPrev" aria-label="Previous reviews">${ARR('M15 5l-7 7 7 7')}</button><button type="button" id="revNext" aria-label="More reviews">${ARR('M9 5l7 7-7 7')}</button></div>` : ''}</div>
      <div class="revs"><div class="rev-track" id="revTrack" tabindex="0" aria-label="Customer reviews">${list.map((r) => `<figure class="rev">
        ${r.rating ? `<div class="stars" aria-label="${r.rating} out of 5 stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>` : ''}
        <blockquote>“${esc(r.text)}”</blockquote>
        <figcaption><span class="av" aria-hidden="true">${esc(initials(r.name))}</span><span><b>${esc(r.name)}</b>${r.place ? `<small>${esc(r.place)}</small>` : ''}</span></figcaption></figure>`).join('')}</div></div>
    </div></section>`;
  };
  Z.homeSections.reviews.after = () => {
    const t = $('#revTrack'); const p = $('#revPrev'); const n = $('#revNext'); if (!t || !p) return;
    const step = () => t.clientWidth * 0.9;
    const upd = () => { p.disabled = t.scrollLeft < 4; n.disabled = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4; };
    p.addEventListener('click', () => t.scrollBy({ left: -step(), behavior: 'smooth' }));
    n.addEventListener('click', () => t.scrollBy({ left: step(), behavior: 'smooth' }));
    t.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  };
})(window.ZKS);
