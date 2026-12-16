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

  // Arrows + automatic scrolling for the category menu.
  // 17 Dec: the menu is a LOOP on every screen size (phone to widescreen), so the arrows are always shown and always
  // work – also on desktop, where all categories used to fit and the arrows were hidden.
  //   • the categories are repeated after (and once before) the real ones; the copies are hidden from screen readers
  //     and keyboard (aria-hidden, tabindex -1), the real links stay in the middle
  //   • the row always stops at the start of a category (CSS scroll-snap), so no category is left cut off on the left
  //   • automatic scrolling: one category every 2.6 s; stops while the mouse is on the menu, and for 5 s after the
  //     visitor uses an arrow, swipes, scrolls or uses the keyboard; off for visitors who asked for less motion
  //   • mouse wheel over the menu moves it one category per notch; trackpad and touch scroll it directly
  Z.ui.bindCategoryMenu = function bindCategoryMenu() {
    const box = document.getElementById('catScroll');
    const nav = document.getElementById('catNav');
    const prev = document.getElementById('catPrev');
    const next = document.getElementById('catNext');
    if (!box || !nav || !prev || !next) return;
    if (nav.dataset.loop) return; // already set up
    nav.dataset.loop = '1';

    const EVERY = 2600;        // automatic scrolling: one category every … ms
    const RESUME_AFTER = 5000; // pause after the visitor uses the menu (ms)
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const originals = [...nav.querySelectorAll('a')];
    if (!originals.length) return;
    originals.forEach((a) => a.classList.add('real'));
    box.classList.remove('fits');
    box.classList.add('loop');
    prev.disabled = false; next.disabled = false;

    let period = 0; // width of one full set of categories (including the gap after it)
    const clone = (a) => { const c = a.cloneNode(true); c.classList.remove('real'); c.classList.add('clone'); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; return c; };
    const jump = (x) => { nav.style.scrollBehavior = 'auto'; nav.scrollLeft = x; nav.style.scrollBehavior = ''; };

    // (re)build the copies so that there is always more than one screen of categories on both sides
    function build() {
      const keep = period ? nav.scrollLeft - period : null;
      nav.querySelectorAll('a.clone').forEach((c) => c.remove());
      originals.slice().reverse().forEach((a) => nav.insertBefore(clone(a), nav.firstChild)); // one set before
      const first = originals[0];
      period = first.getBoundingClientRect().left - nav.querySelector('a.clone').getBoundingClientRect().left;
      if (period < 1) return;
      const after = 1 + Math.ceil(nav.clientWidth / period);
      for (let k = 0; k < after; k++) originals.forEach((a) => nav.appendChild(clone(a)));
      jump(period + (keep !== null ? ((keep % period) + period) % period : 0));
    }
    // keep the position inside the real set (the copies look the same, so the jump is invisible)
    function normalize() {
      if (!period) return;
      if (nav.scrollLeft < period - 1) jump(nav.scrollLeft + period);
      else if (nav.scrollLeft >= 2 * period - 1) jump(nav.scrollLeft - period);
    }
    const all = () => [...nav.querySelectorAll('a')];
    const leftOf = (a) => a.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    const padL = () => parseFloat(getComputedStyle(nav).scrollPaddingLeft) || 0;
    // the category whose start is at (or just after) the left edge
    const startIndex = () => { const x = nav.scrollLeft + padL(); const L = all(); let i = L.findIndex((a) => leftOf(a) >= x - 2); return i < 0 ? 0 : i; };
    let moving = false;
    function goToIndex(i) {
      const L = all(); const a = L[Math.max(0, Math.min(L.length - 1, i))]; if (!a) return;
      moving = true; nav.scrollTo({ left: leftOf(a) - padL(), behavior: still ? 'auto' : 'smooth' });
      clearTimeout(goToIndex.t); goToIndex.t = setTimeout(() => { moving = false; normalize(); }, 700);
    }

    let pausedUntil = 0; let hovering = false; let inside = false;
    const pause = (ms = RESUME_AFTER) => { pausedUntil = Math.max(pausedUntil, Date.now() + ms); };

    // Arrows: → moves a screen forward, so the first category that was cut off on the right starts the row;
    //         ← moves the same amount back. They never switch off: the menu goes round.
    // ← right after → goes back exactly to where → started (remembered per position in the set of categories)
    const n = originals.length; let lastNext = null;
    next.addEventListener('click', () => {
      pause(); normalize();
      const edge = nav.scrollLeft + nav.clientWidth; const L = all();
      let i = L.findIndex((a) => leftOf(a) + a.offsetWidth > edge - 1);
      const s = startIndex(); if (i <= s) i = s + 1;
      lastNext = { from: s % n, to: i % n, by: i - s };
      goToIndex(i);
    });
    prev.addEventListener('click', () => {
      pause(); normalize();
      const s = startIndex();
      if (lastNext && s % n === lastNext.to) { const by = lastNext.by; lastNext = null; return goToIndex(s - by); }
      lastNext = null;
      const L = all(); const x = nav.scrollLeft + padL();
      let i = s; while (i > 0 && x - leftOf(L[i - 1]) <= nav.clientWidth - padL() - 2) i--;
      if (i >= s) i = s - 1;
      goToIndex(i);
    });

    // Mouse wheel: one category per notch (trackpads that scroll sideways keep their own smooth scrolling)
    let wheelAcc = 0; let wheelT = 0;
    nav.addEventListener('wheel', (e) => {
      pause();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // sideways trackpad gesture: let the browser scroll
      e.preventDefault();
      wheelAcc += e.deltaY;
      const now = Date.now();
      if (Math.abs(wheelAcc) >= 30 && now - wheelT > 220) { wheelT = now; normalize(); goToIndex(startIndex() + (wheelAcc > 0 ? 1 : -1)); wheelAcc = 0; }
    }, { passive: false });

    // Keep the menu where the visitor left it when the next page opens (every category opens a new page)
    const KEY = 'zk-catnav2';
    const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ x: period ? (nav.scrollLeft - period) : 0 })); } catch (e) { /* storage blocked */ } };
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) save(); });
    window.addEventListener('pagehide', save);

    let scrollT = 0;
    nav.addEventListener('scroll', () => {
      clearTimeout(scrollT);
      scrollT = setTimeout(() => { if (!moving) normalize(); save(); }, 160); // after a swipe / scroll has stopped
    }, { passive: true });
    ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => box.addEventListener(ev, () => pause(), { passive: true }));
    box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
    box.addEventListener('pointerleave', () => { hovering = false; });
    // only keyboard focus holds the menu (a clicked arrow keeps the focus, and must not stop the automatic scrolling)
    box.addEventListener('focusin', (e) => { inside = e.target.matches(':focus-visible'); if (inside) pause(); });
    box.addEventListener('focusout', () => { inside = false; });
    let rT = 0; let lastW = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth === lastW) return; lastW = window.innerWidth; clearTimeout(rT); rT = setTimeout(build, 150); });

    build();
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { /* ignore */ }
    if (saved && typeof saved.x === 'number' && period) { jump(period + ((saved.x % period) + period) % period); pause(); }

    // the category of the current page: make sure the real link is in view (called by navigation.js too)
    function showCurrent() {
      const a = nav.querySelector('a.real[aria-current=page]'); if (!a || !period) return false;
      // already in view (the real link or one of its copies – e.g. the one that was just clicked): leave the menu still
      const inView = (x) => { const l = leftOf(x); return l >= nav.scrollLeft + padL() - 2 && l + x.offsetWidth <= nav.scrollLeft + nav.clientWidth + 2; };
      if ([...nav.querySelectorAll('a[aria-current=page]')].some(inView)) return true;
      const l = leftOf(a); const r = l + a.offsetWidth;
      if (l < nav.scrollLeft + padL() || r > nav.scrollLeft + nav.clientWidth) jump(l - padL());
      return true;
    }
    if (showCurrent()) pause();
    Z.ui.showCurrentCategory = () => { if (showCurrent()) pause(); };

    if (!still) {
      const timer = setInterval(() => {
        if (!document.body.contains(nav)) return clearInterval(timer);
        if (hovering || inside || moving || document.hidden || Date.now() < pausedUntil || !period) return;
        normalize(); goToIndex(startIndex() + 1);
      }, EVERY);
    }
  };
})(window.ZKS);
