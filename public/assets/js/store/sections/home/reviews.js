/* Home page section: "Feedback from our customers" – a slider of review cards. Each card: the toy's photo (when the
   owner linked the review to a product), stars (only when the customer gave a rating), date, title, review text,
   customer name with a "Verified purchase" tick (only when the review is linked to a real, not cancelled order) and
   the toy's name. The average ("4.8 / 5 from 12 reviews") is worked out from the real published ratings and only
   shown when at least 3 reviews have stars. Reviews: Admin → Customers → Reviews. Hidden while there are none.
   Style: assets/css/store/premium.css (.reviews, .rev …) */
(function (Z) {
  'use strict';
  const { $, esc } = Z;
  Z.homeSections = Z.homeSections || {};
  const STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L10 14.9l-5.3 2.7 1-5.8L1.5 7.7l5.9-.9z"/></svg>';
  const stars = (n) => `<span class="stars" role="img" aria-label="${n} out of 5 stars">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
  const day = (s) => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const TICK = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#0E7F79"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  Z.homeSections.reviews = (d) => {
    const list = d.BOOT.reviews || [];
    if (!list.length) return '';
    const sum = d.BOOT.reviewSummary;
    const ARR = (p) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
    const initials = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    return `<section class="band reviews" aria-labelledby="revH"><div class="wrap">
      <div class="sechead"><div><span class="kicker">Reviews</span><h2 id="revH">Feedback from our customers</h2>
        ${sum ? `<p class="rev-sum">${stars(Math.round(sum.average))}<b>${sum.average.toFixed(1)}/5</b> based on ${sum.count} ${sum.count === 1 ? 'review' : 'reviews'}</p>` : '<p>Messages from families who shopped with us.</p>'}</div>
        ${list.length > 1 ? `<div class="rev-nav"><button class="rbtn" type="button" id="revPrev" aria-label="Previous reviews">${ARR('M15 5l-7 7 7 7')}</button><button class="rbtn" type="button" id="revNext" aria-label="More reviews">${ARR('M9 5l7 7-7 7')}</button></div>` : ''}</div>
      <div class="revs"><div class="rev-track" id="revTrack" tabindex="0" aria-label="Customer reviews">${list.map((r) => {
        const link = r.product_slug ? '/p/' + esc(r.product_slug) : '';
        return `<figure class="rev${r.product_image ? ' has-pic' : ''}">
        ${r.product_image ? `<a class="rev-pic" href="${link}" tabindex="-1" aria-hidden="true"><img src="${esc(r.product_image)}" alt="" loading="lazy" decoding="async"></a>` : ''}
        <div class="rev-body">
          <div class="rev-top">${r.rating ? stars(r.rating) : '<span></span>'}${r.review_date ? `<time datetime="${esc(r.review_date)}">${esc(day(r.review_date))}</time>` : ''}</div>
          ${r.title ? `<h3>${esc(r.title)}</h3>` : ''}
          <blockquote>${esc(r.text)}</blockquote>
          <figcaption><span class="av" aria-hidden="true">${esc(initials(r.name))}</span><span><b>${esc(r.name)}${r.verified ? `<span class="ver" title="Verified purchase">${TICK}<span class="sr">Verified purchase</span></span>` : ''}</b>${r.place ? `<small>${esc(r.place)}</small>` : ''}</span></figcaption>
          ${r.product_name ? `<a class="rev-prod" href="${link}">${esc(r.product_name)}</a>` : ''}
        </div></figure>`; }).join('')}</div></div>
    </div></section>`;
  };
  Z.homeSections.reviews.after = () => {
    const t = $('#revTrack'); const p = $('#revPrev'); const n = $('#revNext'); if (!t || !p) return;
    const step = () => { const c = t.querySelector('.rev'); return c ? c.getBoundingClientRect().width + 18 : t.clientWidth; };
    const upd = () => { p.disabled = t.scrollLeft < 4; n.disabled = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4; };
    p.addEventListener('click', () => t.scrollBy({ left: -step(), behavior: 'smooth' }));
    n.addEventListener('click', () => t.scrollBy({ left: step(), behavior: 'smooth' }));
    t.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  };
})(window.ZKS);
