/* Home page section: "Watch & discover" – tall video cards in a row that slides sideways by itself.
   Videos are added in Admin → Settings → Videos (YouTube links or .mp4 links, with an optional poster picture).
   17 Dec: while no video is added there, the 8 short animated toy clips in assets/videos/ are shown
   (ZK_SITE.defaultVideos in site-config.js; made with tools/make-toy-videos.py). Your own videos replace them.
   The row moves one card every 4 s (stops while the mouse is on it, after a swipe / arrow click, and while a video
   plays; off for visitors who asked for less motion). The arrows go round. Nothing plays or loads until a card is tapped: the card shows its poster, and the
   video (or YouTube player) is loaded only then, one at a time. Style: assets/css/store/premium.css (.vids, .vcard) */
(function (Z) {
  'use strict';
  const { esc, $, $$ } = Z;
  Z.homeSections = Z.homeSections || {};
  const PLAY = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  const ARR = (p) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;

  // the owner's videos (Admin → Settings → Videos), or the default toy clips while none is added
  function videoList(d) {
    const own = (d.S.videos || []).filter((v) => v && v.src);
    if (own.length) return own;
    return ((window.ZK_SITE || {}).defaultVideos || []).filter((v) => v && v.src).map((v) => ({ kind: 'file', ...v }));
  }

  Z.homeSections.videos = function (d) {
    const list = videoList(d);
    if (!list.length) return '';
    return `<section class="band vids" aria-labelledby="vidH"><div class="wrap">
      <div class="sechead"><div><span class="kicker">Toy videos</span><h2 id="vidH">Watch &amp; discover</h2><p>Short clips full of play ideas – from building blocks and toy cars to puzzles, crafts and pretend play. Tap a video to play it.</p></div>
        ${list.length > 2 ? `<div class="rev-nav"><button class="rbtn" type="button" id="vPrev" aria-label="Previous videos">${ARR('M15 5l-7 7 7 7')}</button><button class="rbtn" type="button" id="vNext" aria-label="More videos">${ARR('M9 5l7 7-7 7')}</button></div>` : ''}</div>
      <div class="vtrack" id="vTrack">${list.map((v, i) => {
        const poster = v.poster || (v.kind === 'youtube' ? `https://i.ytimg.com/vi/${encodeURIComponent(v.src)}/hqdefault.jpg` : '');
        return `<figure class="vcard" data-v="${i}"><button type="button" class="vplay" aria-label="Play video: ${esc(v.title || 'Zeekaboo video')}">${poster ? `<img src="${esc(poster)}" alt="" loading="lazy" decoding="async">` : ''}<span class="vbtn">${PLAY}</span></button>${v.title ? `<figcaption>${esc(v.title)}</figcaption>` : ''}</figure>`;
      }).join('')}</div></div></section>`;
  };

  Z.homeSections.videos.after = function (d) {
    const track = $('#vTrack'); if (!track) return;
    const list = videoList(d);
    const stopAll = () => $$('.vcard.on', track).forEach((c) => { const m = c.querySelector('video,iframe'); if (m) m.remove(); c.classList.remove('on'); });
    track.addEventListener('click', (e) => {
      const b = e.target.closest('.vplay'); if (!b) return;
      const card = b.closest('.vcard'); const v = list[+card.dataset.v];
      stopAll(); // only one video at a time
      card.classList.add('on');
      const m = v.kind === 'youtube'
        ? Object.assign(document.createElement('iframe'), { src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.src)}?autoplay=1&playsinline=1&rel=0`, title: v.title || 'Zeekaboo video', allow: 'autoplay; encrypted-media; picture-in-picture', allowFullscreen: true })
        : Object.assign(document.createElement('video'), { src: v.src, controls: true, autoplay: true, playsInline: true, preload: 'auto', poster: v.poster || '' });
      card.appendChild(m);
      if (m.tagName === 'VIDEO') { const pr = m.play(); if (pr && pr.catch) pr.catch(() => { /* the visitor can press play */ }); }
    });
    const gap = () => parseFloat(getComputedStyle(track).columnGap) || 16;
    const step = () => (track.querySelector('.vcard') || track).getBoundingClientRect().width + gap();
    const atEnd = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    const playing = () => !!track.querySelector('.vcard.on');
    let holdUntil = 0; let hovering = false; let inside = false;
    const hold = (ms = 8000) => { holdUntil = Date.now() + ms; };
    const go = (dir) => {
      if (dir > 0 && atEnd()) return track.scrollTo({ left: 0, behavior: 'smooth' });
      if (dir < 0 && track.scrollLeft < 4) return track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' });
      track.scrollBy({ left: dir * step(), behavior: 'smooth' });
    };
    const p = $('#vPrev'); const n = $('#vNext');
    if (p) p.addEventListener('click', () => { hold(); go(-1); });
    if (n) n.addEventListener('click', () => { hold(); go(1); });
    ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => track.addEventListener(ev, () => hold(), { passive: true }));
    const sec = track.closest('.vids');
    sec.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
    sec.addEventListener('pointerleave', () => { hovering = false; });
    sec.addEventListener('focusin', (e) => { inside = e.target.matches(':focus-visible'); }); // keyboard focus only (a clicked arrow keeps the focus) sec.addEventListener('focusout', () => { inside = false; });
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) {
      const timer = setInterval(() => {
        if (!document.body.contains(track)) return clearInterval(timer);
        if (hovering || inside || playing() || document.hidden || Date.now() < holdUntil || track.scrollWidth <= track.clientWidth + 4) return;
        go(1);
      }, 4000);
    }
  };
})(window.ZKS);
