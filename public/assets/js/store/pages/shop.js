/* Zeekaboo store – product listings: All toys, category pages, search results and sale.
   Filters: age, sort, category, on sale. "Show more toys" loads the next 24. */
(function (Z) {
  'use strict';
  const { $, esc, C, TINT, deco, AGES, api } = Z;

  async function shop(params, catSlug) {
    const CATS = Z.CATS; const card = Z.card; const go = Z.go;
    const cat = catSlug ? CATS.find((c) => c.slug === catSlug) : null;
    if (catSlug && !cat) return Z.notFound();
    const q = params.get('q') || ''; const age = params.get('age') || ''; const sort = params.get('sort') || 'featured'; const sale = params.get('sale') === '1';
    const title = cat ? cat.name : q ? `Results for "${q}"` : sale ? 'Toys on sale' : age ? `Toys for ${age === '9+' ? '9+ years' : age + ' years'}` : 'All toys';
    Z.setTitle(cat ? cat.name : q ? 'Search' : 'All toys');
    const qs = (extra = {}) => { const p = new URLSearchParams(); if (q) p.set('q', q); if (age) p.set('age', age); if (sort !== 'featured') p.set('sort', sort); if (sale) p.set('sale', '1'); Object.entries(extra).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k))); const s = p.toString(); return s ? '?' + s : ''; };
    const base = catSlug ? '/c/' + catSlug : q ? '/search' : '/shop';
    const apiQ = (page) => { const p = new URLSearchParams({ limit: '24', page: String(page), sort }); if (cat) p.set('cat', cat.slug); if (q) p.set('q', q); if (age) p.set('age', age); if (sale) p.set('sale', '1'); return '/products?' + p; };
    const data = await api(apiQ(1));
    const col = cat ? cat.color : 'teal';
    Z.app.innerHTML = `<section class="band cband pat" style="--bandc:${cat ? TINT[cat.color] : '#DDF4F1'};--sq:${C[col] || C.teal};padding-top:0">${deco('#FFFFFF', ['#F7457A', '#FFB81C', '#9B7BE0', '#22BDB5'])}<div class="wrap">
      <div class="phead"><div class="crumbs"><a href="/">Home</a> / ${cat ? '<a href="/shop">All toys</a> / ' + esc(cat.name) : esc(title)}</div>
      <div class="sechead"><div><h1>${esc(title)}</h1>${cat && cat.description ? `<p>${esc(cat.description)}</p>` : ''}</div></div></div>
      <div class="tools">
        <label class="sr" for="fAge">Age</label><select id="fAge"><option value="">All ages</option>${AGES.map((a) => `<option value="${a.id}"${a.id === age ? ' selected' : ''}>${a.id} years</option>`).join('')}</select>
        <label class="sr" for="fSort">Sort</label><select id="fSort">${[['featured', 'Featured'], ['new', 'Newest'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['name', 'Name']].map(([v, l]) => `<option value="${v}"${v === sort ? ' selected' : ''}>${l}</option>`).join('')}</select>
        ${!cat ? `<label class="sr" for="fCat">Category</label><select id="fCat"><option value="">All categories</option>${CATS.map((c) => `<option value="${esc(c.slug)}">${esc(c.name)}</option>`).join('')}</select>` : ''}
        <label class="tg"><input type="checkbox" id="fSale"${sale ? ' checked' : ''}> On sale</label>
        ${q ? `<a class="chip" href="${base === '/search' ? '/shop' : base}${qs({ q: '' })}" style="text-decoration:none">"${esc(q)}" ×</a>` : ''}
        <span class="res" id="res">${data.total} ${data.total === 1 ? 'toy' : 'toys'}</span>
      </div>
      <div class="grid" id="grid">${data.items.length ? data.items.map(card).join('') : `<div class="empty"><h3 style="font-size:24px">No toys found</h3><p style="color:var(--soft)">Try another search or clear the filters.</p><a class="btn pink" href="/shop">Show all toys</a></div>`}</div>
      <div class="more" id="more"></div>
    </div></section>`;
    if (q) $('#q').value = q;
    // Filters
    const nav = (extra) => go(base + qs(extra), { replace: true });
    $('#fAge').addEventListener('change', (e) => nav({ age: e.target.value }));
    $('#fSort').addEventListener('change', (e) => nav({ sort: e.target.value === 'featured' ? '' : e.target.value }));
    $('#fSale').addEventListener('change', (e) => nav({ sale: e.target.checked ? '1' : '' }));
    if ($('#fCat')) $('#fCat').addEventListener('change', (e) => go((e.target.value ? '/c/' + e.target.value : base) + qs()));
    // "Show more toys"
    let page = 1;
    const moreBtn = () => { $('#more').innerHTML = page * data.limit < data.total ? '<button class="btn ghost" type="button" id="moreBtn">Show more toys</button>' : ''; const b = $('#moreBtn'); if (b) b.addEventListener('click', loadMore); };
    async function loadMore() {
      const b = $('#moreBtn'); b.disabled = true; b.textContent = 'Loading…';
      try { page += 1; const d = await api(apiQ(page)); $('#grid').insertAdjacentHTML('beforeend', d.items.map(card).join('')); } catch (e) { Z.toast(e.message); page -= 1; }
      moreBtn();
    }
    moreBtn();
  }

  Z.shop = shop;
})(window.ZKS);
