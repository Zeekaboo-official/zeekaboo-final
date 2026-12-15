/* Home page section: "Play, explore & discover" – tall video cards in a row you can scroll sideways.
   Videos are added in Admin → Settings → Videos (YouTube links or .mp4 links, with an optional poster picture).
   Hidden while no video is added. Nothing plays or loads until a card is tapped: the card shows its poster, and the
   video (or YouTube player) is loaded only then, one at a time. Style: assets/css/store/premium.css (.vids, .vcard) */
(function (Z) {
  'use strict';
  const { esc, $, $$ } = Z;
  Z.homeSections = Z.homeSections || {};
  const PLAY = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  const ARR = (p) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;

  Z.homeSections.videos = function (d) {
    const list = (d.S.videos || []).filter((v) => v && v.src);
    if (!list.length) return '';
    return `<section class="band vids"><div class="wrap">
      <div class="sechead"><div><span class="kicker">Zeekaboo videos</span><h2>Play, explore &amp; discover</h2><p>See our toys in action.</p></div>
        ${list.length > 2 ? `<div class="rev-nav"><button class="rbtn" type="button" id="vPrev" aria-label="Previous videos">${ARR('M15 5l-7 7 7 7')}</button><button class="rbtn" type="button" id="vNext" aria-label="More videos">${ARR('M9 5l7 7-7 7')}</button></div>` : ''}</div>
      <div class="vtrack" id="vTrack">${list.map((v, i) => {
        const poster = v.poster || (v.kind === 'youtube' ? `https://i.ytimg.com/vi/${encodeURIComponent(v.src)}/hqdefault.jpg` : '');
        return `<figure class="vcard" data-v="${i}"><button type="button" class="vplay" aria-label="Play video: ${esc(v.title || 'Zeekaboo video')}">${poster ? `<img src="${esc(poster)}" alt="" loading="lazy" decoding="async">` : ''}<span class="vbtn">${PLAY}</span></button>${v.title ? `<figcaption>${esc(v.title)}</figcaption>` : ''}</figure>`;
      }).join('')}</div></div></section>`;
  };

  Z.homeSections.videos.after = function (d) {
    const track = $('#vTrack'); if (!track) return;
    const list = (d.S.videos || []).filter((v) => v && v.src);
    const stopAll = () => $$('.vcard.on', track).forEach((c) => { const m = c.querySelector('video,iframe'); if (m) m.remove(); c.classList.remove('on'); });
    track.addEventListener('click', (e) => {
      const b = e.target.closest('.vplay'); if (!b) return;
      const card = b.closest('.vcard'); const v = list[+card.dataset.v];
      stopAll(); // only one video at a time
      card.classList.add('on');
      const m = v.kind === 'youtube'
        ? Object.assign(document.createElement('iframe'), { src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.src)}?autoplay=1&playsinline=1&rel=0`, title: v.title || 'Zeekaboo video', allow: 'autoplay; encrypted-media; picture-in-picture', allowFullscreen: true })
        : Object.assign(document.createElement('video'), { src: v.src, controls: true, autoplay: true, playsInline: true, poster: v.poster || '' });
      card.appendChild(m);
    });
    const step = () => (track.querySelector('.vcard') || track).clientWidth + 16;
    const p = $('#vPrev'); const n = $('#vNext');
    if (p) p.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    if (n) n.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  };
})(window.ZKS);
