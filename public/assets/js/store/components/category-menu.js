/* Component: category menu – the coloured pills under the header ("All toys" + every category from the admin panel).
   Style: assets/css/store/header.css (.navband, .cats, .catscroll, .cbtn)
   bindCategoryMenu(): the left/right arrows and the slow automatic scrolling of the pills. */
(function (Z) {
  'use strict';
  const { esc, TINT, C, art, onC } = Z;
  Z.ui = Z.ui || {};
  Z.ui.categoryMenu = function categoryMenu(CATS) {
    const nav = [{ slug: '', ...window.ZK_SITE.allToysLink }].concat(CATS);
    // Colour of the current category's chip: darker shades where the text is white, so it stays easy to read
    const SOLID = { pink: '#D62D60', teal: '#0E7F79', lav: '#7254C4' };
    return nav.map((c) => `<a href="${c.slug ? '/c/' + c.slug : '/shop'}" data-nav="${c.slug || 'all'}" style="--tint:${TINT[c.color] || TINT.pink};--solid:${SOLID[c.color] || C[c.color] || C.pink};--on:${onC(c.color)}"><span class="ni">${art(c.art, c.color === 'ink' ? 'pink' : c.color)}</span>${esc(c.name)}</a>`).join('');
  };

  // Arrows + automatic scrolling for the category menu
  Z.ui.bindCategoryMenu = function bindCategoryMenu() {
    const box = document.getElementById('catScroll');
    const nav = document.getElementById('catNav');
    const prev = document.getElementById('catPrev');
    const next = document.getElementById('catNext');
    if (!box || !nav || !prev || !next) return;

    const SPEED = 30;          // automatic scrolling speed, pixels per second
    const RESUME_AFTER = 4000; // pause after the visitor uses the arrows, swipes or scrolls the menu (ms)
    const END_PAUSE = 1500;    // short rest at each end before turning round (ms)
    const max = () => nav.scrollWidth - nav.clientWidth;

    // Arrows are shown only when the categories don't all fit; they are dimmed at either end
    function update() {
      const m = max();
      box.classList.toggle('fits', m <= 1);
      prev.disabled = nav.scrollLeft <= 1;
      next.disabled = nav.scrollLeft >= m - 1;
    }

    // Keep the menu where the visitor left it. Every category opens a new page, and a new page used to draw the menu
    // scrolled back to the start – so after each click the visitor had to scroll to the next categories again.
    // The position is saved while scrolling / clicking and put back when the next page draws the menu.
    const KEY = 'zk-catnav';
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { /* storage blocked */ }
    // jump without the smooth-scroll animation (otherwise the automatic scrolling below starts from the old place)
    const jump = (x) => { nav.style.scrollBehavior = 'auto'; nav.scrollLeft = x; nav.style.scrollBehavior = ''; };
    if (saved && typeof saved.x === 'number') jump(saved.x);
    // make sure the category of the current page is visible (called again by navigation.js once it has marked the
    // current category)
    function showCurrent() {
      const curA = nav.querySelector('a[aria-current=page]'); if (!curA) return false;
      const l = curA.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft; const r = l + curA.offsetWidth;
      if (l < nav.scrollLeft) jump(l - 8); else if (r > nav.scrollLeft + nav.clientWidth) jump(r - nav.clientWidth + 8);
      return true;
    }
    const curA = showCurrent();
    const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ x: nav.scrollLeft, dir })); } catch (e) { /* ignore */ } };

    let pausedUntil = 0; let hovering = false; let dir = saved && saved.dir === -1 ? -1 : 1; let pos = nav.scrollLeft; let last = 0; let selfScroll = false;
    const pause = (ms = RESUME_AFTER) => { pausedUntil = Math.max(pausedUntil, performance.now() + ms); };
    if (saved || curA) pause(); // just arrived on a category: hold still for a moment
    Z.ui.showCurrentCategory = () => { if (showCurrent()) { pos = nav.scrollLeft; pause(); } };
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) save(); });
    window.addEventListener('pagehide', save);
    let saveT = 0;

    prev.addEventListener('click', () => { pause(); dir = -1; nav.scrollBy({ left: -nav.clientWidth * 0.7, behavior: 'smooth' }); });
    next.addEventListener('click', () => { pause(); dir = 1; nav.scrollBy({ left: nav.clientWidth * 0.7, behavior: 'smooth' }); });
    nav.addEventListener('scroll', () => { if (!selfScroll) { pos = nav.scrollLeft; pause(); } selfScroll = false; update(); clearTimeout(saveT); saveT = setTimeout(save, 150); }, { passive: true });
    ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach((ev) => box.addEventListener(ev, () => pause(), { passive: true }));
    // a mouse resting on the menu holds it still (touch screens use the pause above instead)
    box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
    box.addEventListener('pointerleave', () => { hovering = false; });
    window.addEventListener('resize', update);
    update();

    function step(t) {
      const dt = last ? Math.min(t - last, 100) : 0; last = t;
      const m = max();
      if (m > 1 && !hovering && !document.hidden && t >= pausedUntil) {
        pos += dir * SPEED * dt / 1000;
        if (pos >= m) { pos = m; dir = -1; pause(END_PAUSE); }
        if (pos <= 0) { pos = 0; dir = 1; pause(END_PAUSE); }
        const px = Math.round(pos);
        if (px !== nav.scrollLeft) { selfScroll = true; nav.scrollLeft = px; }
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  };
})(window.ZKS);
