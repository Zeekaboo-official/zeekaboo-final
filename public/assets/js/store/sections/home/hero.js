/* Home page section: Hero – the banner slider at the top. Slides are edited in Admin → Settings → Home page slides.
   Pictures/colours for each slide style: SCENES and THEME below. Style: assets/css/store/home.css (.hero, .slide…) */
(function (Z) {
  'use strict';
  const { $, $$, esc, art } = Z;
  Z.homeSections = Z.homeSections || {};
  // Pictures and colours for each banner style
  const SCENES = {
    mascot: { sun: '#FFD66B,#FFB81C', toys: [['ball', 'teal'], ['blocks', 'teal'], ['bear', 'gold'], ['car', 'pink']], main: 'mascot', stc: ['var(--pink-deep)', '#fff'] },
    sale: { sun: '#FF8FB0,#F7457A', toys: [['dice', 'pink'], ['ball', 'mint'], ['train', 'teal'], ['rattle', 'gold']], main: ['car', 'teal'], stc: ['var(--gold)', '#2A1650'] },
    gift: { sun: '#FFFFFF,#FFD66B', toys: [['bunny', 'lav'], ['rattle', 'pink'], ['bear', 'gold'], ['duck', 'gold']], main: ['gift', 'pink'], stc: ['var(--teal-deep)', '#fff'] },
    store: { sun: '#C8B6F2,#9B7BE0', toys: [['crayons', 'gold'], ['puzzle', 'mint'], ['scooter', 'sky'], ['robot', 'sky']], main: 'mascot', stc: ['var(--pink-deep)', '#fff'] },
  };
  // (THEME colours are no longer used by the premium look; kept for reference)
  const THEME = { aqua: ['#7FDCD2', ['#FFB81C', '#F7457A', '#9B7BE0', '#F7457A']], pink: ['#FF9DBA', ['#FFB81C', '#22BDB5', '#FFB81C', '#22BDB5']], gold: ['#FFC53D', ['#F7457A', '#22BDB5', '#9B7BE0', '#F7457A']], lav: ['#B49FEE', ['#FFB81C', '#F7457A', '#22BDB5', '#FFB81C']] };

  // Each slide: text on the left, picture on the right. Picture = the slide's photo (Admin → Settings → Home page slides),
  // otherwise a photo of a top-pick product (once product photos are uploaded), otherwise the Zeekaboo character.
  // The old cartoon toys, stickers and background shapes are no longer drawn; the sticker text is shown as a small note.
  function slideHTML(s, i, n, photo) {
    const mascot = Z.state.mascot;
    const sc = SCENES[s.art] || SCENES.mascot;
    const H = i === 0 ? 'h1' : 'h2';
    const img = s.image || photo;
    const scene = img
      ? `<div class="photo"><img src="${esc(img)}" alt="${esc(s.image ? s.title + ' ' + (s.highlight || '') : 'Toy from the Zeekaboo shop')}"${i ? ' loading="lazy"' : ''}></div>`
      : `<div class="sun"></div>${sc.main === 'mascot' ? `<div class="main hero-mark" data-mascot>${mascot}</div>` : `<div class="main">${art(...sc.main)}</div>`}`;
    const note = s.sticker ? `<p class="hero-note"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>${esc(s.sticker.replace(/\s+/g, ' '))}</p>` : '';
    return `<div class="slide th-${esc(s.theme)}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${n}">
      <div class="wrap"><div>${s.tag ? `<span class="pill">${esc(s.tag)}</span>` : ''}
        <${H}>${esc(s.title)} <span class="hl">${esc(s.highlight)}</span></${H}>
        <p>${esc(s.text)}</p>
        <div class="ctas">${s.button ? `<a class="btn pink" href="${esc(s.link || '/shop')}">${esc(s.button)}</a>` : ''}${s.art === 'store' ? `<a class="btn ghost" href="${esc(Z.mapsLink)}" target="_blank" rel="noopener">Get directions</a>` : i === 0 ? '<a class="btn ghost" href="/page/contact">Visit our store</a>' : ''}</div>${note}</div>
      <div class="scene"${img ? '' : ' aria-hidden="true"'}>${scene}</div></div></div>`;
  }

  // Slider: arrows, dots, swipe, keyboard, auto-play every 6 seconds.
  // Auto-play keeps going after the visitor uses the arrows, dots or swipes; it rests while a mouse is over the
  // banner or the browser tab is hidden. Devices set to "reduce motion" still change slides, without the slide animation.
  const AUTOPLAY_MS = 6000;
  function startSlider() {
    const box = $('#slides'); if (!box) return;
    const hero = box.closest('.hero');
    const slides = $$('.slide', box); const dots = $('#dots'); const n = slides.length;
    if (n < 2) { $$('.sbtn').forEach((b) => b.remove()); return; }
    dots.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Show slide ${i + 1}"></button>`).join('');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cur = 0; let timer; let hovering = false;
    const show = (i) => { cur = (i + n) % n; box.scrollTo({ left: box.clientWidth * cur, behavior: calm ? 'auto' : 'smooth' }); mark(); };
    const mark = () => $$('button', dots).forEach((d, i) => d.setAttribute('aria-current', String(i === cur)));
    const tick = () => {
      if (!document.body.contains(box)) { clearInterval(timer); return; }
      if (!hovering && !document.hidden) show(cur + 1);
    };
    const auto = () => { clearInterval(timer); timer = setInterval(tick, AUTOPLAY_MS); };
    dots.addEventListener('click', (e) => { const i = $$('button', dots).indexOf(e.target.closest('button')); if (i >= 0) { show(i); auto(); } });
    $('#sPrev').addEventListener('click', () => { show(cur - 1); auto(); });
    $('#sNext').addEventListener('click', () => { show(cur + 1); auto(); });
    box.addEventListener('scroll', () => { const i = Math.round(box.scrollLeft / box.clientWidth); if (i !== cur) { cur = i; mark(); } }, { passive: true });
    box.addEventListener('pointerdown', () => clearInterval(timer));
    ['pointerup', 'pointercancel', 'touchend'].forEach((ev) => box.addEventListener(ev, auto, { passive: true }));
    hero.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
    hero.addEventListener('pointerleave', () => { hovering = false; });
    window.addEventListener('resize', () => box.scrollTo({ left: box.clientWidth * cur, behavior: 'auto' }));
    box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { show(cur + 1); auto(); } if (e.key === 'ArrowLeft') { show(cur - 1); auto(); } });
    mark(); auto();
  }

  // d = { S, CATS, BOOT, slides, featured, fresh, card } (see assets/js/store/pages/home.js)
  Z.homeSections.hero = function (d) {
    const { slides } = d;
    // product photos available for slides without their own photo (one per slide, in order)
    const photos = ((d.featured && d.featured.items) || []).concat((d.fresh && d.fresh.items) || []).map((p) => p.images && p.images[0] && p.images[0].large).filter(Boolean);
    const ARR = (p) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2A1650" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
    return `${slides.length ? `<section class="hero" aria-roledescription="carousel" aria-label="Highlights"><div class="slides" id="slides" tabindex="0">${slides.map((s, i) => slideHTML(s, i, slides.length, photos[i])).join('')}</div>
      <button class="sbtn prev" type="button" id="sPrev" aria-label="Previous slide">${ARR('M15 5l-7 7 7 7')}</button><button class="sbtn next" type="button" id="sNext" aria-label="Next slide">${ARR('M9 5l7 7-7 7')}</button><div class="dots" id="dots"></div></section>` : ''}`;
  };
  // Runs after the page is drawn
  Z.homeSections.hero.after = startSlider;
  Object.assign(Z, { slideHTML, startSlider });
})(window.ZKS);
