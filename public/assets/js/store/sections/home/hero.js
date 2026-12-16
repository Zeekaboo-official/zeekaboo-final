/* Home page section: Hero – the banner slider at the top. First the designed Zeekaboo slides (Coming soon, Free delivery,
   Toys for every age, Special offers – see builtInSlides below and site-config.js → heroSlides), then the slides from
   Admin → Settings → Home page slides.
   Pictures/colours for each slide style: SCENES and THEME below. Style: assets/css/store/home.css (.hero, .slide…) */
(function (Z) {
  'use strict';
  const { $, $$, esc, art } = Z;
  Z.homeSections = Z.homeSections || {};
  // Pictures for the slides from Admin → Settings → Home page slides (when the slide has no photo of its own):
  // flat Zeekaboo drawings in the brand colours – a gift for "gift", a price tag for "sale", the shop front for
  // "store" and the Zeekaboo character for the others. Each slide's colour comes from its colour setting (theme).
  const SLIDE_ART = {
    gift: `<svg class="hs-art" viewBox="0 0 420 320" aria-hidden="true"><circle cx="210" cy="165" r="140" fill="rgba(255,255,255,.55)"/>
      <path d="M78 74l6 14 14 6-14 6-6 14-6-14-14-6 14-6zM344 60l5 11 11 5-11 5-5 11-5-11-11-5 11-5z" fill="#FFB81C"/>
      <rect x="118" y="150" width="184" height="128" rx="14" fill="#D62D60"/><rect x="104" y="114" width="212" height="48" rx="12" fill="#F7457A"/>
      <rect x="196" y="114" width="28" height="164" fill="#FFB81C"/>
      <path d="M210 114c-26-40-74-36-62-8 8 16 40 12 62 8zM210 114c26-40 74-36 62-8-8 16-40 12-62 8z" fill="#FFB81C"/></svg>`,
    sale: `<svg class="hs-art" viewBox="0 0 420 320" aria-hidden="true"><circle cx="210" cy="160" r="140" fill="rgba(255,255,255,.55)"/>
      <g transform="rotate(-14 210 160)"><path d="M120 110h150l60 50-60 50H120a16 16 0 0 1-16-16v-68a16 16 0 0 1 16-16z" fill="#D62D60"/>
      <circle cx="290" cy="160" r="12" fill="#fff"/><text x="190" y="178" text-anchor="middle" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="52" fill="#fff">SALE</text></g></svg>`,
    store: `<svg class="hs-art" viewBox="0 0 420 320" aria-hidden="true"><circle cx="210" cy="165" r="140" fill="rgba(255,255,255,.55)"/>
      <rect x="100" y="130" width="220" height="150" rx="10" fill="#fff"/><path d="M90 96h240l-10 44H100z" fill="#2A1650"/>
      <path d="M100 140c0 16 22 16 22 0 0 16 22 16 22 0 0 16 22 16 22 0 0 16 22 16 22 0 0 16 22 16 22 0 0 16 22 16 22 0 0 16 22 16 22 0 0 16 22 16 22 0 0 16 22 16 22 0" fill="#D62D60"/>
      <rect x="128" y="180" width="70" height="100" rx="6" fill="#0E7F79"/><circle cx="186" cy="232" r="4" fill="#fff"/>
      <rect x="218" y="180" width="76" height="56" rx="6" fill="#E4F5F2"/><circle cx="244" cy="214" r="12" fill="#FFB81C"/><rect x="258" y="200" width="22" height="26" rx="4" fill="#F7457A"/>
      <text x="210" y="125" text-anchor="middle" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="22" fill="#fff">ZEEKABOO</text></svg>`,
  };
  const THEMES = ['aqua', 'pink', 'gold', 'lav'];

  // A slide from Admin → Settings → Home page slides, drawn in the same design as the built-in slides
  function slideHTML(s, i, n, photo) {
    const H = i === 0 ? 'h1' : 'h2';
    const img = s.image || photo;
    // same dark look as the two designed slides before it (deep teal background, white text, gold highlight)
    const theme = 'aqua'; void THEMES;
    const scene = img
      ? `<div class="hs-photo"><img src="${esc(img)}" alt="${esc(s.image ? s.title + ' ' + (s.highlight || '') : 'Toy from the Zeekaboo shop')}"${i ? ' loading="lazy"' : ''}></div>`
      : (SLIDE_ART[s.art] || `<div class="hs-mascot" data-mascot>${Z.state.mascot}</div>`);
    const note = s.sticker && s.tag ? `<p class="hero-note"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>${esc(s.sticker.replace(/\s+/g, ' '))}</p>` : '';
    return `<div class="slide hs hs-a hs-a-${theme}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${n}">
      <div class="wrap"><div class="hs-text">${s.tag || s.sticker ? `<span class="pill">${esc(s.tag || s.sticker)}</span>` : ''}
        <${H}>${esc(s.title)} <span class="hl">${esc(s.highlight)}</span></${H}>
        ${s.text ? `<p>${esc(s.text)}</p>` : ''}
        <div class="ctas">${s.button ? `<a class="btn ${theme === 'aqua' ? 'gold' : 'pink'}" href="${esc(s.link || '/shop')}">${esc(s.button)}</a>` : ''}${s.art === 'store' ? `<a class="btn line" href="${esc(Z.mapsLink)}" target="_blank" rel="noopener">Get directions</a>` : ''}</div>${note}</div>
      <div class="scene hs-scene"${img ? '' : ' aria-hidden="true"'}>${scene}</div></div></div>`;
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

  // ---------- Designed slides (drawn in code, no stock pictures). Order / on-off: site-config.js → heroSlides ----------
  // All figures come from the shop's real settings and products: delivery fees from Admin → Settings → Delivery,
  // discounts from products that really have a lower price, counts from the live catalog.
  const rs = (n) => 'Rs ' + Number(n).toLocaleString('en-PK');
  const ART = {
    // phone with a delivery route + map pin, parcel box, truck and stopwatch (original Zeekaboo artwork)
    delivery: `<svg class="hs-art" viewBox="0 0 420 320" aria-hidden="true">
      <circle cx="250" cy="160" r="150" fill="rgba(255,255,255,.06)"/><circle cx="250" cy="160" r="105" fill="rgba(255,255,255,.07)"/>
      <rect x="168" y="22" width="132" height="246" rx="22" fill="#2A1650"/><rect x="176" y="40" width="116" height="210" rx="12" fill="#FFF7EC"/>
      <rect x="216" y="29" width="36" height="5" rx="2.5" fill="#4C3A78"/>
      <path d="M196 214 C 214 170, 260 196, 250 150 S 270 96, 262 78" fill="none" stroke="#D62D60" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 11"/>
      <circle cx="196" cy="214" r="8" fill="#0E7F79"/><circle cx="196" cy="214" r="3.5" fill="#fff"/>
      <path d="M262 46c-14 0-24 10-24 23 0 17 24 39 24 39s24-22 24-39c0-13-10-23-24-23z" fill="#D62D60"/><circle cx="262" cy="69" r="9" fill="#fff"/>
      <g transform="translate(40 168)"><path d="M0 34 60 6l64 28-64 30z" fill="#F7C873"/><path d="M0 34v62l60 30V64z" fill="#E0A243"/><path d="M124 34v62l-64 30V64z" fill="#C98A2E"/>
        <path d="M30 20l64 28v18l-14-6V42L16 14z" fill="#fff" opacity=".85"/><text x="90" y="104" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="20" fill="#7A4A10" transform="skewY(-25) translate(0 40)">Z</text></g>
      <g transform="translate(286 196)"><rect x="0" y="20" width="84" height="54" rx="8" fill="#FFB81C"/><path d="M84 34h26l20 22v18H84z" fill="#F59E0B"/><rect x="92" y="40" width="22" height="14" rx="3" fill="#FFF7EC"/>
        <circle cx="22" cy="78" r="12" fill="#2A1650"/><circle cx="22" cy="78" r="5" fill="#fff"/><circle cx="106" cy="78" r="12" fill="#2A1650"/><circle cx="106" cy="78" r="5" fill="#fff"/>
        <path d="M-34 36h24M-44 50h30M-30 64h18" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/></g>
      <g transform="translate(330 46)"><circle cx="30" cy="34" r="30" fill="#fff"/><circle cx="30" cy="34" r="23" fill="none" stroke="#2A1650" stroke-width="5"/><rect x="24" y="-4" width="12" height="9" rx="3" fill="#2A1650"/>
        <path d="M30 34V20M30 34l9 6" stroke="#D62D60" stroke-width="5" stroke-linecap="round"/></g>
    </svg>`,
    // parcel with a "NEW" tag and sparkles (new toys on the way)
    coming: `<svg class="hs-art" viewBox="0 0 420 320" aria-hidden="true">
      <circle cx="210" cy="170" r="140" fill="rgba(255,255,255,.06)"/>
      <path d="M64 78l6 14 14 6-14 6-6 14-6-14-14-6 14-6zM356 58l5 11 11 5-11 5-5 11-5-11-11-5 11-5zM350 236l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#FFB81C"/>
      <circle cx="92" cy="246" r="6" fill="#F7457A"/><circle cx="318" cy="150" r="5" fill="#22BDB5"/>
      <path d="M120 140 210 104l90 36-90 38z" fill="#F7C873"/><path d="M120 140v94l90 40v-96z" fill="#E0A243"/><path d="M300 140v94l-90 40v-96z" fill="#C98A2E"/>
      <path d="M162 123l90 37v26l-18-7v-17l-90-37z" fill="#fff" opacity=".9"/>
      <g transform="rotate(12 300 96)"><rect x="244" y="72" width="112" height="48" rx="24" fill="#D62D60"/><text x="300" y="105" text-anchor="middle" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="26" fill="#fff">NEW</text></g>
    </svg>`,
    // building blocks, a ball and a toy car (toys for every age)
    toys: `<svg class="hs-art" viewBox="0 0 420 320" aria-hidden="true">
      <circle cx="210" cy="165" r="140" fill="rgba(255,255,255,.7)"/>
      <rect x="96" y="196" width="72" height="72" rx="10" fill="#D62D60"/><rect x="168" y="196" width="72" height="72" rx="10" fill="#0E7F79"/><rect x="132" y="124" width="72" height="72" rx="10" fill="#FFB81C"/>
      <text x="132" y="246" text-anchor="middle" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="40" fill="#fff">Z</text><text x="204" y="246" text-anchor="middle" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="40" fill="#fff">K</text><text x="168" y="174" text-anchor="middle" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="40" fill="#2A1650">B</text>
      <circle cx="300" cy="116" r="42" fill="#7254C4"/><path d="M260 106c26 10 54 10 80 0M262 130c26-10 52-10 76 0" fill="none" stroke="#fff" stroke-width="6"/>
      <g transform="translate(254 206)"><path d="M6 36h104l-6-20-22-4-14-14H42L26 14 10 18z" fill="#F7457A"/><rect x="0" y="30" width="116" height="20" rx="8" fill="#D62D60"/><circle cx="28" cy="54" r="12" fill="#2A1650"/><circle cx="90" cy="54" r="12" fill="#2A1650"/><circle cx="28" cy="54" r="4" fill="#fff"/><circle cx="90" cy="54" r="4" fill="#fff"/><path d="M46 4h14v14H36z" fill="#E4F5F2"/></g>
    </svg>`,
  };

  function builtInSlides(d) {
    const S = d.S; const dl = S.delivery || {}; const promo = (d.home && d.home.promo) || {};
    const on = (window.ZK_SITE.heroSlides || ['coming', 'delivery', 'toys', 'offers']);
    const out = [];
    const photos = (list) => (list || []).map((p) => p.images && p.images[0] && { src: p.images[0].medium || p.images[0].large, name: p.name, slug: p.slug }).filter(Boolean);
    on.forEach((k) => {
      if (k === 'coming') {
        out.push({ cls: 'hs-coming', html: `<span class="pill">Coming soon</span>
          <TAG>New toys are <span class="hl">on the way</span></TAG>
          <p>Fresh arrivals, gift ideas and new offers are coming to Zeekaboo. Join our list and be the first to know.</p>
          <div class="ctas"><a class="btn gold" href="#newsEmail" data-news>Get notified</a><a class="btn line" href="/shop?sort=new">See what's new</a></div>`, art: ART.coming });
      }
      if (k === 'delivery') {
        const allFree = !Number(dl.karachiFee) && !Number(dl.otherFee);
        const over = Number(dl.freeOver) || 0;
        if (!allFree && !over) return; // no free delivery offered: no slide
        out.push({ cls: 'hs-delivery', html: `<span class="pill">${allFree ? 'On all orders' : 'On orders over ' + esc(rs(over))}</span>
          <TAG><span class="big">Free delivery</span> <span class="hl">across Pakistan</span></TAG>
          <p>${allFree ? 'Every order is delivered free to your door.' : `Spend ${esc(rs(over))} or more and we deliver free to your door.`}${dl.karachiDays ? ` Karachi in ${esc(dl.karachiDays)}` : ''}${dl.otherDays ? `, other cities in ${esc(dl.otherDays)}.` : '.'}</p>
          <div class="ctas"><a class="btn gold" href="/shop">Shop now</a><a class="btn line" href="/page/shipping">Delivery details</a></div>`, art: ART.delivery });
      }
      if (k === 'toys') {
        const cats = d.CATS.filter((c) => c.count).slice(0, 6);
        if (!cats.length) return;
        const pics = photos((d.home && d.home.fresh) || []).slice(0, 3);
        out.push({ cls: 'hs-toys', html: `<span class="pill">Toys for every age</span>
          <TAG>Play, learn <span class="hl">and grow</span></TAG>
          <p>From baby's first rattle to RC cars and STEM kits – find the right toy for every child.</p>
          <div class="hs-chips">${cats.map((c) => `<a href="/c/${esc(c.slug)}">${esc(c.name)}<small>${c.count}</small></a>`).join('')}</div>
          <div class="ctas"><a class="btn pink" href="/shop">Shop all toys</a></div>`,
          art: pics.length >= 2 ? `<div class="hs-collage">${pics.map((p, j) => `<a href="/p/${esc(p.slug)}" class="c${j}"><img src="${esc(p.src)}" alt="${esc(p.name)}" loading="lazy"></a>`).join('')}</div>` : ART.toys });
      }
      if (k === 'offers') {
        if (!promo.maxOff || !promo.saleCount) return; // only when real discounts exist
        const pics = photos(d.home.offers).slice(0, 2);
        out.push({ cls: 'hs-offers', html: `<span class="pill">Special offers</span>
          <TAG><span class="big">Up to ${promo.maxOff}% off</span> <span class="hl">${promo.saleCount} ${promo.saleCount === 1 ? 'toy' : 'toys'} on offer</span></TAG>
          <p>Real price drops on toys in stock – while stocks last.</p>
          <div class="ctas"><a class="btn ink" href="/shop?type=sale">Shop the offers</a></div>`,
          art: pics.length ? `<div class="hs-collage two">${pics.map((p, j) => `<a href="/p/${esc(p.slug)}" class="c${j}"><img src="${esc(p.src)}" alt="${esc(p.name)}" loading="lazy"></a>`).join('')}<span class="hs-burst">-${promo.maxOff}%</span></div>` : `<div class="hs-percent"><b>${promo.maxOff}%</b><span>OFF</span></div>` });
      }
    });
    return out;
  }

  function designedHTML(s, i, n) {
    const H = i === 0 ? 'h1' : 'h2';
    return `<div class="slide hs ${s.cls}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${n}">
      <div class="wrap"><div class="hs-text">${s.html.replace(/<TAG>/g, '<' + H + '>').replace(/<\/TAG>/g, '</' + H + '>')}</div>
      <div class="scene hs-scene">${s.art}</div></div></div>`;
  }

  // d = { S, CATS, BOOT, slides, featured, fresh, home, card } (see assets/js/store/pages/home.js)
  Z.homeSections.hero = function (d) {
    const { slides: allSlides } = d; const slides = allSlides;
    const designed = builtInSlides(d);
    // an admin slide that only advertises the sale is left out while the designed "Special offers" slide (with the
    // real discount) is shown, so the same offer is not shown twice
    const hasOffers = designed.some((x) => x.cls === 'hs-offers');
    const max = window.ZK_SITE.heroAdminSlides === undefined ? 1 : window.ZK_SITE.heroAdminSlides;
    const own = slides.filter((x) => !(hasOffers && /[?&](sale=1|type=sale)\b/.test(x.link || ''))).slice(0, max);
    const n = designed.length + own.length;
    // product photos available for admin slides without their own photo (one per slide, in order)
    const photos = ((d.featured && d.featured.items) || []).concat((d.fresh && d.fresh.items) || []).map((p) => p.images && p.images[0] && p.images[0].large).filter(Boolean);
    const ARR = (p) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2A1650" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
    return `${n ? `<section class="hero" aria-roledescription="carousel" aria-label="Highlights"><div class="slides" id="slides" tabindex="0">${designed.map((s, i) => designedHTML(s, i, n)).join('')}${own.map((s, i) => slideHTML(s, designed.length + i, n, photos[i])).join('')}</div>
      <button class="sbtn prev" type="button" id="sPrev" aria-label="Previous slide">${ARR('M15 5l-7 7 7 7')}</button><button class="sbtn next" type="button" id="sNext" aria-label="Next slide">${ARR('M9 5l7 7-7 7')}</button><div class="dots" id="dots"></div></section>` : ''}`;
  };
  // Runs after the page is drawn
  Z.homeSections.hero.after = function () {
    startSlider();
    // "Get notified" → newsletter box in the footer
    document.querySelectorAll('[data-news]').forEach((a) => a.addEventListener('click', (e) => { const f = $('#newsEmail'); if (!f) return; e.preventDefault(); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => f.focus({ preventScroll: true }), 400); }));
  };
  Object.assign(Z, { slideHTML, startSlider });
})(window.ZKS);
