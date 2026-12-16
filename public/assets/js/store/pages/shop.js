/* Zeekaboo store – product listings: All toys, category pages, search results and sale.
   Filters (left column on laptops, a "Filters" panel on phones and tablets):
     category, age group, price range, availability, product type (new arrivals, top picks, on sale, best sellers)
   Sorting: featured, newest, price, name, best selling. "Show more toys" loads the next 24.
   Every filter is kept in the page address (e.g. /shop?age=0-2,3-5&type=sale&sort=low), so a filtered list can be
   shared or bookmarked. The products come from the server: GET /api/products (backend/services/catalog.js). */
(function (Z) {
  'use strict';
  const { $, $$, esc, C, TINT, deco, AGES, api } = Z;

  const SORTS = [['featured', 'Featured'], ['new', 'Newest first'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['name', 'Name: A to Z'], ['best', 'Best selling']];
  const TYPES = [['new', 'New arrivals'], ['featured', 'Top picks'], ['sale', 'On sale'], ['best', 'Best sellers']];
  const AGE_LABEL = { '0-2': 'Baby (0–2 yrs)', '3-5': 'Toddler (3–5 yrs)', '6-8': 'Kids (6–8 yrs)', '9+': 'Big kids (9+ yrs)' };
  const listOf = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);

  async function shop(params, catSlug) {
    const CATS = Z.CATS; const card = Z.card; const BOOT = Z.BOOT;
    const cat = catSlug ? CATS.find((c) => c.slug === catSlug) : null;
    if (catSlug && !cat) return Z.notFound();
    const sorts = SORTS.filter(([v]) => v !== 'best' || BOOT.hasSales);
    const types = TYPES.filter(([v]) => v !== 'best' || BOOT.hasSales);

    // ---------- filter state (from the address) ----------
    const types0 = new Set(listOf(params.get('type')));
    if (params.get('sale') === '1') types0.add('sale'); // older links: /shop?sale=1
    const st = {
      q: params.get('q') || '',
      cats: cat ? [] : listOf(params.get('cat')).filter((s) => CATS.some((c) => c.slug === s)),
      ages: listOf(params.get('age')).filter((a) => AGES.some((x) => x.id === a)),
      min: Math.max(0, parseInt(params.get('min'), 10) || 0),
      max: Math.max(0, parseInt(params.get('max'), 10) || 0),
      stock: ['in', 'out'].includes(params.get('stock')) ? params.get('stock') : '',
      types: [...types0].filter((t) => types.some(([v]) => v === t)),
      sort: sorts.some(([v]) => v === params.get('sort')) ? params.get('sort') : 'featured',
    };
    const base = cat ? '/c/' + cat.slug : st.q ? '/search' : '/shop';
    const qs = () => {
      const p = new URLSearchParams();
      if (st.q) p.set('q', st.q);
      if (st.cats.length) p.set('cat', st.cats.join(','));
      if (st.ages.length) p.set('age', st.ages.join(','));
      if (st.min) p.set('min', String(st.min));
      if (st.max) p.set('max', String(st.max));
      if (st.stock) p.set('stock', st.stock);
      if (st.types.length) p.set('type', st.types.join(','));
      if (st.sort !== 'featured') p.set('sort', st.sort);
      const s = p.toString(); return s ? '?' + s : '';
    };
    const apiQ = (page) => {
      const p = new URLSearchParams({ limit: '24', page: String(page), sort: st.sort });
      if (cat) p.set('cat', cat.slug); else if (st.cats.length) p.set('cat', st.cats.join(','));
      if (st.q) p.set('q', st.q);
      if (st.ages.length) p.set('age', st.ages.join(','));
      if (st.min) p.set('min', String(st.min));
      if (st.max) p.set('max', String(st.max));
      if (st.stock) p.set('stock', st.stock);
      if (st.types.length) p.set('type', st.types.join(','));
      return '/products?' + p;
    };
    const titleNow = () => {
      if (cat) return cat.name;
      if (st.q) return `Results for "${st.q}"`;
      if (st.types.length === 1 && !st.cats.length && !st.ages.length) return { new: 'New arrivals', featured: 'Top picks', sale: 'Toys on sale', best: 'Best sellers' }[st.types[0]];
      if (st.ages.length === 1 && !st.cats.length && !st.types.length) return `Toys for ${st.ages[0] === '9+' ? '9+ years' : st.ages[0] + ' years'}`;
      return 'All toys';
    };
    Z.setTitle(cat ? cat.name : st.q ? 'Search' : titleNow());

    // ---------- page frame ----------
    const col = cat ? cat.color : 'teal';
    const check = (name, value, label, on, extra = '') => `<label class="fck"><input type="checkbox" name="${name}" value="${esc(value)}"${on ? ' checked' : ''}><span>${label}</span>${extra}</label>`;
    const radio = (name, value, label, on) => `<label class="fck"><input type="radio" name="${name}" value="${esc(value)}"${on ? ' checked' : ''}><span>${label}</span></label>`;
    const catGroup = cat
      ? `<ul class="fcats">${[{ slug: '', name: 'All toys' }].concat(CATS).map((c) => `<li><a href="${c.slug ? '/c/' + esc(c.slug) : '/shop'}"${c.slug === cat.slug ? ' aria-current="page"' : ''}>${esc(c.name)}${c.count !== undefined ? `<span>${c.count}</span>` : ''}</a></li>`).join('')}</ul>`
      : CATS.map((c) => check('cat', c.slug, esc(c.name), st.cats.includes(c.slug))).join('');
    Z.app.innerHTML = `<section class="band cband pat shop-band" style="--bandc:${cat ? TINT[cat.color] : '#DDF4F1'};--sq:${C[col] || C.teal};padding-top:0">${deco('#FFFFFF', ['#F7457A', '#FFB81C', '#9B7BE0', '#22BDB5'])}<div class="wrap">
      <div class="phead">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">›</span>${cat ? `<a href="/shop">All toys</a><span aria-hidden="true">›</span><span aria-current="page">${esc(cat.name)}</span>` : `<span aria-current="page" id="crumbNow">${esc(titleNow())}</span>`}</nav>
        <div class="sechead"><div><h1 id="shopTitle">${esc(titleNow())}</h1>${cat && cat.description ? `<p>${esc(cat.description)}</p>` : ''}</div></div>
      </div>
      <div class="shopl">
        <div class="scrim" id="fscrim"></div>
        <aside class="filters" id="filters" aria-label="Filters">
          <div class="fhead"><h2>Filters</h2><button class="x" type="button" id="fClose" aria-label="Close filters">×</button></div>
          <form class="fbody" id="fForm" novalidate>
            <fieldset class="fgp"><legend>${cat ? 'Categories' : 'Category'}</legend>${catGroup}</fieldset>
            <fieldset class="fgp"><legend>Age group</legend>${AGES.map((a) => check('age', a.id, esc(AGE_LABEL[a.id] || a.label), st.ages.includes(a.id))).join('')}</fieldset>
            <fieldset class="fgp"><legend>Price (Rs)</legend>
              <div class="fprice"><label><span class="sr">Minimum price</span><input type="number" name="min" min="0" step="50" inputmode="numeric" placeholder="Min" value="${st.min || ''}"></label><span aria-hidden="true">–</span>
                <label><span class="sr">Maximum price</span><input type="number" name="max" min="0" step="50" inputmode="numeric" placeholder="Max" value="${st.max || ''}"></label>
                <button class="btn ghost sm" type="submit">Go</button></div>
              <p class="ferr" id="priceErr" role="alert"></p></fieldset>
            <fieldset class="fgp"><legend>Availability</legend>${radio('stock', '', 'All', !st.stock)}${radio('stock', 'in', 'In stock', st.stock === 'in')}${radio('stock', 'out', 'Out of stock', st.stock === 'out')}</fieldset>
            <fieldset class="fgp"><legend>Product type</legend>${types.map(([v, l]) => check('type', v, l, st.types.includes(v))).join('')}</fieldset>
          </form>
          <div class="ffoot"><button class="btn ghost" type="button" id="fClear">Clear filters</button><button class="btn pink" type="button" id="fDone">Show toys</button></div>
        </aside>
        <div class="results">
          <div class="rbar">
            <button class="btn ghost fopen" type="button" id="fOpen" aria-controls="filters" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filters<span class="fn" id="fCount" hidden></span></button>
            <span class="res" id="res" role="status" aria-live="polite"></span>
            <label class="sortl"><span>Sort by</span><select id="fSort">${sorts.map(([v, l]) => `<option value="${v}"${v === st.sort ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          </div>
          <div class="achips" id="chips"></div>
          <div class="grid" id="grid">${'<div class="card sk" aria-hidden="true"><div class="pic"></div><div class="body"><span></span><span></span></div></div>'.repeat(8)}</div>
          <div class="more" id="more"></div>
        </div>
      </div>
    </div></section>`;
    if (st.q) $('#q').value = st.q;

    // ---------- drawing the results ----------
    let page = 1; let data = null; let reqNo = 0;
    const activeCount = () => st.cats.length + st.ages.length + (st.min ? 1 : 0) + (st.max ? 1 : 0) + (st.stock ? 1 : 0) + st.types.length;
    function chips() {
      const list = [];
      if (st.q) list.push(['q', '', `"${st.q}"`]);
      st.cats.forEach((s) => list.push(['cat', s, (CATS.find((c) => c.slug === s) || {}).name || s]));
      st.ages.forEach((a) => list.push(['age', a, AGE_LABEL[a] || a]));
      if (st.min) list.push(['min', '', 'From ' + Z.rs(st.min)]);
      if (st.max) list.push(['max', '', 'Up to ' + Z.rs(st.max)]);
      if (st.stock) list.push(['stock', '', st.stock === 'in' ? 'In stock' : 'Out of stock']);
      st.types.forEach((t) => list.push(['type', t, (TYPES.find(([v]) => v === t) || [0, t])[1]]));
      $('#chips').innerHTML = list.length ? list.map(([k, v, l]) => `<button class="achip" type="button" data-k="${k}" data-v="${esc(v)}" aria-label="Remove filter: ${esc(l)}">${esc(l)}<span aria-hidden="true">×</span></button>`).join('') + (list.length > 1 ? '<button class="aclear" type="button" data-clear>Clear all</button>' : '') : '';
      const n = activeCount(); const fc = $('#fCount'); fc.hidden = !n; fc.textContent = n;
    }
    const empty = () => `<div class="empty"><h3 style="font-size:24px">No toys found</h3><p style="color:var(--soft)">Try another search or remove some filters.</p>${activeCount() || st.q ? '<button class="btn pink" type="button" data-clear>Clear filters</button>' : '<a class="btn pink" href="/shop">Show all toys</a>'}</div>`;
    function moreBtn() {
      $('#more').innerHTML = data && page * data.limit < data.total ? '<button class="btn ghost" type="button" id="moreBtn">Show more toys</button>' : '';
      const b = $('#moreBtn'); if (b) b.addEventListener('click', loadMore);
    }
    async function load({ push = true } = {}) {
      const my = ++reqNo; page = 1;
      $('#grid').setAttribute('aria-busy', 'true');
      try {
        const d = await api(apiQ(1));
        if (my !== reqNo) return; // a newer filter change already started
        data = d;
        $('#grid').innerHTML = d.items.length ? d.items.map(card).join('') : empty();
        const t = `${d.total} ${d.total === 1 ? 'toy' : 'toys'}`;
        $('#res').textContent = t; $('#fDone').textContent = d.total ? `Show ${t}` : 'Show toys';
      } catch (e) {
        // the toys could not be loaded: short message, "Try again" and the error reference (also in the server log)
        $('#grid').innerHTML = `<div class="empty" role="alert"><p>The toys could not be loaded. ${esc(e.message)}</p>${e.ref ? `<p class="muted" style="font-size:13px">Error reference: ${esc(e.ref)}</p>` : ''}<button class="btn pink" type="button" id="retryGrid">Try again</button></div>`;
        $('#retryGrid').addEventListener('click', () => location.reload());
      }
      $('#grid').removeAttribute('aria-busy');
      if (!cat) { const t = titleNow(); $('#shopTitle').textContent = t; if ($('#crumbNow')) $('#crumbNow').textContent = t; }
      chips(); moreBtn();
      if (push) Z.R.replace(base + qs());
    }
    async function loadMore() {
      const b = $('#moreBtn'); b.disabled = true; b.textContent = 'Loading…';
      try { page += 1; const d = await api(apiQ(page)); $('#grid').insertAdjacentHTML('beforeend', d.items.map(card).join('')); } catch (e) { Z.toast(e.message); page -= 1; }
      moreBtn();
    }

    // ---------- filter controls ----------
    const form = $('#fForm');
    function readChecks() {
      if (!cat) st.cats = $$('input[name=cat]:checked', form).map((i) => i.value);
      st.ages = $$('input[name=age]:checked', form).map((i) => i.value);
      st.stock = ($('input[name=stock]:checked', form) || {}).value || '';
      st.types = $$('input[name=type]:checked', form).map((i) => i.value);
    }
    function readPrice() {
      const min = Math.max(0, parseInt(form.min.value, 10) || 0); const max = Math.max(0, parseInt(form.max.value, 10) || 0);
      if (min && max && min > max) { $('#priceErr').textContent = 'The minimum price must be lower than the maximum price.'; return false; }
      $('#priceErr').textContent = ''; st.min = min; st.max = max; return true;
    }
    form.addEventListener('change', (e) => {
      if (e.target.name === 'min' || e.target.name === 'max') { if (readPrice()) load(); return; }
      readChecks(); load();
    });
    form.addEventListener('submit', (e) => { e.preventDefault(); if (readPrice()) load(); });
    $('#fSort').addEventListener('change', (e) => { st.sort = e.target.value; load(); });
    function clearAll() {
      st.cats = []; st.ages = []; st.min = 0; st.max = 0; st.stock = ''; st.types = []; st.q = '';
      $$('input[type=checkbox]', form).forEach((i) => { i.checked = false; });
      const all = $('input[name=stock][value=""]', form); if (all) all.checked = true;
      form.min.value = ''; form.max.value = ''; $('#priceErr').textContent = ''; $('#q').value = '';
      if (base === '/search') { Z.go('/shop', { replace: true }); return; }
      load();
    }
    $('#fClear').addEventListener('click', clearAll);
    $('#app').addEventListener('click', (e) => {
      if (e.target.closest('[data-clear]')) { clearAll(); return; }
      const c = e.target.closest('.achip'); if (!c) return;
      const { k, v } = c.dataset;
      if (k === 'q') { st.q = ''; $('#q').value = ''; if (base === '/search') { Z.go('/shop' + qs(), { replace: true }); return; } }
      if (k === 'cat') { st.cats = st.cats.filter((x) => x !== v); const i = $(`input[name=cat][value="${CSS.escape(v)}"]`, form); if (i) i.checked = false; }
      if (k === 'age') { st.ages = st.ages.filter((x) => x !== v); const i = $(`input[name=age][value="${CSS.escape(v)}"]`, form); if (i) i.checked = false; }
      if (k === 'type') { st.types = st.types.filter((x) => x !== v); const i = $(`input[name=type][value="${CSS.escape(v)}"]`, form); if (i) i.checked = false; }
      if (k === 'min') { st.min = 0; form.min.value = ''; }
      if (k === 'max') { st.max = 0; form.max.value = ''; }
      if (k === 'stock') { st.stock = ''; $('input[name=stock][value=""]', form).checked = true; }
      load();
    });

    // Filters panel on phones and tablets
    const panel = $('#filters');
    let lastFocus = null;
    const openF = () => { lastFocus = document.activeElement; panel.classList.add('on'); $('#fscrim').classList.add('on'); $('#fOpen').setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('locked'); $('#fClose').focus(); };
    const closeF = () => { if (!panel.classList.contains('on')) return; panel.classList.remove('on'); $('#fscrim').classList.remove('on'); $('#fOpen').setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('locked'); if (lastFocus) lastFocus.focus(); };
    $('#fOpen').addEventListener('click', openF);
    $('#fClose').addEventListener('click', closeF);
    $('#fDone').addEventListener('click', closeF);
    $('#fscrim').addEventListener('click', closeF);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeF(); });

    await load({ push: false });
  }

  Z.shop = shop;
})(window.ZKS);
