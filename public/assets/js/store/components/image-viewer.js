/* Component: full-screen photo viewer for product photos (opened by clicking the big photo on a product page).
   Previous / next (buttons, ← → keys, swipe), thumbnails, click or double-tap the photo to zoom 2× (move the mouse to
   look around), Esc or × to close. Photos keep their own shape (never stretched).
   Style: assets/css/store/premium.css (.lb …) */
(function (Z) {
  'use strict';
  const { $, $$, esc } = Z;
  Z.ui = Z.ui || {};
  let box = null; let items = []; let cur = 0; let lastFocus = null;

  function build() {
    box = document.createElement('div');
    box.className = 'lb'; box.id = 'lb';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML = `<div class="lb-top"><span id="lbCount" aria-live="polite"></span><button class="lb-x" type="button" id="lbClose" aria-label="Close photo viewer">×</button></div>
      <div class="lb-stage" id="lbStage"><img id="lbImg" alt=""><button class="lb-nav prev" type="button" id="lbPrev" aria-label="Previous photo">‹</button><button class="lb-nav next" type="button" id="lbNext" aria-label="Next photo">›</button></div>
      <div class="lb-thumbs" id="lbThumbs"></div>`;
    document.body.appendChild(box);
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', () => go(cur - 1));
    $('#lbNext').addEventListener('click', () => go(cur + 1));
    $('#lbThumbs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });
    const stage = $('#lbStage'); const img = $('#lbImg');
    // zoom: click the photo; move the pointer to look around while zoomed
    img.addEventListener('click', (e) => {
      if (moved) return;
      const z = stage.classList.toggle('zoomed');
      if (z) origin(e); else img.style.transformOrigin = '';
    });
    stage.addEventListener('pointermove', (e) => { if (stage.classList.contains('zoomed')) origin(e); });
    function origin(e) { const r = img.getBoundingClientRect(); img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; }
    stage.addEventListener('click', (e) => { if (e.target === stage) close(); });
    // swipe left / right (when not zoomed)
    let x0 = null; let moved = false;
    stage.addEventListener('pointerdown', (e) => { x0 = e.clientX; moved = false; });
    stage.addEventListener('pointerup', (e) => {
      if (x0 === null) return; const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50 && !stage.classList.contains('zoomed')) { moved = true; go(cur + (dx < 0 ? 1 : -1)); setTimeout(() => { moved = false; }, 50); }
    });
    // keys work wherever the focus is while the viewer is open
    document.addEventListener('keydown', (e) => {
      if (!box.classList.contains('on')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(cur + 1);
      else if (e.key === 'ArrowLeft') go(cur - 1);
      else if (e.key === 'Tab') { // keep keyboard focus inside the viewer
        const f = $$('button:not([hidden])', box).filter((b) => b.offsetParent); const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  function go(i) {
    const n = items.length; cur = (i + n) % n;
    const it = items[cur]; const img = $('#lbImg');
    $('#lbStage').classList.remove('zoomed'); img.style.transformOrigin = '';
    img.src = it.src; img.alt = it.alt || '';
    $('#lbCount').textContent = n > 1 ? `Photo ${cur + 1} of ${n}` : '';
    $('#lbPrev').hidden = $('#lbNext').hidden = n < 2;
    $$('#lbThumbs button').forEach((b, k) => b.setAttribute('aria-current', String(k === cur)));
    if (typeof Z.ui.onViewerChange === 'function') Z.ui.onViewerChange(cur);
  }

  Z.ui.openViewer = function openViewer(list, start = 0, onChange) {
    if (!list || !list.length) return;
    if (!box) build();
    items = list; Z.ui.onViewerChange = onChange || null;
    $('#lbThumbs').innerHTML = list.length > 1 ? list.map((it, i) => `<button type="button" data-i="${i}" aria-label="Photo ${i + 1}"><img src="${esc(it.thumb || it.src)}" alt="" loading="lazy"></button>`).join('') : '';
    lastFocus = document.activeElement;
    box.classList.add('on'); document.documentElement.classList.add('locked');
    go(start);
    $('#lbClose').focus();
  };
  function close() {
    if (!box || !box.classList.contains('on')) return;
    box.classList.remove('on'); document.documentElement.classList.remove('locked');
    if (lastFocus) lastFocus.focus();
  }
  Z.ui.closeViewer = close;
})(window.ZKS);
