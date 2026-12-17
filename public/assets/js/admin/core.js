/* Zeekaboo admin panel – shared helpers: login check, talking to the store data, toast messages,
   yes/no box, status labels and small HTML helpers. Every admin page loads this first. */
(function () {
  'use strict';
  const { C, TINT, art, ARTS, COLORS } = window.ZK;
  const root = document.getElementById('root');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const rs = (n) => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const dt = (d) => new Date(d).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });
  const STATUS = { pending: 'New', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
  const PAY = { unpaid: 'Unpaid', awaiting_verification: 'Check payment', paid: 'Paid', failed: 'Failed', refunded: 'Refunded' };
  const METHOD = { cod: 'Cash on Delivery', payfast: 'PayFast (card/wallet)', bank: 'Bank / wallet transfer' };
  const AGES = ['0-2', '3-5', '6-8', '9+'];
  const K = (window.ZKA = { me: null, views: {} });
  const A = window.ZK_ASSETS || { logo: '/assets/logo.svg', mark: '/assets/mark.svg' };
  const H = window.ZK_HASH || { get: () => location.hash, set: (h) => { location.hash = h; }, onChange: (fn) => window.addEventListener('hashchange', fn) };
  // In-page yes/no box (browser pop-ups are blocked in some places)
  function ask(msg, yes = 'Yes') {
    return new Promise((done) => {
      const d = document.createElement('div'); d.className = 'ask';
      d.innerHTML = `<div class="askbox" role="dialog" aria-modal="true"><p>${esc(msg)}</p><div><button class="btn ghost" type="button" data-n>Cancel</button><button class="btn pink" type="button" data-y>${esc(yes)}</button></div></div>`;
      document.body.appendChild(d); d.querySelector('[data-y]').focus();
      const end = (v) => { d.remove(); document.removeEventListener('keydown', key); done(v); };
      const key = (e) => { if (e.key === 'Escape') end(false); };
      document.addEventListener('keydown', key);
      d.addEventListener('click', (e) => { if (e.target.closest('[data-y]')) end(true); else if (e.target.closest('[data-n]') || e.target === d) end(false); });
    });
  }

  async function api(path, opts = {}) {
    const isForm = opts.body instanceof FormData;
    const res = await fetch('/api/admin' + path, {
      method: opts.method || 'GET', credentials: 'same-origin',
      headers: { 'X-Requested-With': 'zeekaboo-admin', ...(opts.body && !isForm ? { 'Content-Type': 'application/json' } : {}) },
      body: opts.body ? (isForm ? opts.body : JSON.stringify(opts.body)) : undefined,
    });
    let data = {}; try { data = await res.json(); } catch (e) { /* empty */ }
    if (res.status === 401 && path !== '/login') { K.me = null; K.login(); throw new Error(data.error || 'Please log in.'); }
    if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong.'), { status: res.status });
    return data;
  }
  let tT;
  function toast(t, err) { const el = $('#toast'); el.textContent = t; el.className = 'toast on' + (err ? ' err' : ''); clearTimeout(tT); tT = setTimeout(() => { el.className = 'toast'; }, 2600); }
  const fail = (e) => toast(e.message, true);
  const pill = (k, map) => `<span class="pill ${esc(k)}">${esc(map[k] || k)}</span>`;
  const thumbOf = (p) => (p.images && p.images[0] ? `<img src="${esc(p.images[0].small)}" alt="">` : art(p.art, p.color));
  const opts = (list, cur) => list.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(cur ?? '') ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const main = () => $('#main');
  function top(title, actions = '') { return `<div class="top"><div style="display:flex;gap:10px;align-items:center"><button class="btn ghost sm menu-btn" type="button" id="menuBtn" aria-label="Menu">☰</button><h1>${title}</h1></div><div class="acts">${actions}</div></div>`; }
  function bindMenu() { const b = $('#menuBtn'); if (b) b.addEventListener('click', () => $('#side').classList.toggle('on')); }
  const qsHash = () => new URLSearchParams((H.get().split('?')[1]) || '');
  function pager(d, page, sec, q) {
    const pages = Math.ceil(d.total / d.limit); if (pages <= 1) return `<p class="muted" style="margin:10px 0 0">${d.total} total</p>`;
    const link = (p) => { const x = new URLSearchParams(q); x.set('page', p); return `#/${sec}?${x}`; };
    return `<div class="pager"><span class="muted">${d.total} total · page ${page} of ${pages}</span>${page > 1 ? `<a class="btn ghost sm" href="${link(page - 1)}">← Prev</a>` : ''}${page < pages ? `<a class="btn ghost sm" href="${link(page + 1)}">Next →</a>` : ''}</div>`;
  }
  let catCache = null;
  const loadCats = async () => (catCache = (await api('/categories')).items);
  Object.assign(K, { root, $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, bindMenu, qsHash, pager, loadCats });
})();
