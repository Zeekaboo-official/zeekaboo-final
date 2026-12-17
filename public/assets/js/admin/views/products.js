/* Zeekaboo admin panel – Products: product list (filters, quick stock edit, show/hide) and the add/edit product form with photos. */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, pager, loadCats, qsHash } = K;
  const route = () => K.route();

  // ---------- products ----------

  async function products() {
    const q = qsHash(); const page = +(q.get('page') || 1);
    const [d, cats] = await Promise.all([api('/products?' + q.toString()), loadCats()]);
    main().innerHTML = top('Products', '<a class="btn ghost" href="#/products/import">Import many (CSV + photos)</a><a class="btn pink" href="#/products/new">+ Add product</a>') + `<div class="card">
      <form class="filters" id="pf"><input name="q" placeholder="Search name or SKU" value="${esc(q.get('q'))}">
        <select name="cat"><option value="">All categories</option>${opts(cats.map((c) => [c.id, c.name]), q.get('cat'))}</select>
        <select name="status"><option value="">Shown & hidden</option>${opts([['active', 'Shown in store'], ['hidden', 'Hidden']], q.get('status'))}</select>
        <select name="stock"><option value="">Any stock</option>${opts([['low', 'Low / sold out']], q.get('stock'))}</select>
        <button class="btn" type="submit">Filter</button>${[...q].length ? '<a class="btn ghost" href="#/products">Clear</a>' : ''}</form>
      ${d.items.length ? `<div class="tbl"><table><thead><tr><th></th><th>Product</th><th>Price</th><th>Stock</th><th>In store</th><th></th></tr></thead><tbody>
      ${d.items.map((p) => `<tr data-id="${p.id}"><td><div class="th" style="background:${TINT[p.color] || TINT.pink}">${thumbOf(p)}</div></td>
        <td><a href="#/products/${p.id}"><b>${esc(p.name)}</b></a><br><span class="muted">${esc(p.category ? p.category.name : 'No category')}${p.sku ? ' · ' + esc(p.sku) : ''}${p.featured ? ' · ⭐ Top pick' : ''}</span></td>
        <td>${rs(p.price)}${p.compare_at ? `<br><s class="muted">${rs(p.compare_at)}</s>` : ''}</td>
        <td><input class="stockin${p.stock <= 3 ? ' low' : ''}" type="number" min="0" value="${p.stock}" data-stock aria-label="Stock for ${esc(p.name)}"></td>
        <td><label class="switch"><input type="checkbox" data-active${p.active ? ' checked' : ''} aria-label="Show ${esc(p.name)} in store"><span></span></label></td>
        <td style="white-space:nowrap"><a class="btn ghost sm" href="#/products/${p.id}">Edit</a> <a class="btn ghost sm" href="/p/${esc(p.slug)}" target="_blank" rel="noopener">View</a></td></tr>`).join('')}</tbody></table></div>`
    : `<p class="muted">No products found. <a href="#/products/new">Add your first product</a>.</p>`}${pager(d, page, 'products', q)}</div>`;
    $('#pf').addEventListener('submit', (e) => { e.preventDefault(); const p = new URLSearchParams(); new FormData(e.target).forEach((v, k) => { if (v) p.set(k, v); }); H.set('#/products' + (p.toString() ? '?' + p : '')); });
    $$('[data-stock]').forEach((inp) => inp.addEventListener('change', async () => { const id = inp.closest('tr').dataset.id; try { await api('/products/' + id, { method: 'PATCH', body: { stock: +inp.value } }); inp.classList.toggle('low', +inp.value <= 3); toast('Stock saved'); } catch (e) { fail(e); } }));
    $$('[data-active]').forEach((inp) => inp.addEventListener('change', async () => { const id = inp.closest('tr').dataset.id; try { await api('/products/' + id, { method: 'PATCH', body: { active: inp.checked } }); toast(inp.checked ? 'Shown in store' : 'Hidden from store'); } catch (e) { fail(e); inp.checked = !inp.checked; } }));
  }

  async function productForm(id) {
    const [cats, br] = await Promise.all([loadCats(), api('/brands').catch(() => ({ items: [], ready: false }))]);
    const p = id ? await api('/products/' + id) : { name: '', description: '', category_id: cats[0] ? cats[0].id : '', ages: [], price: '', compare_at: '', stock: 10, sku: '', badge: '', featured: false, active: true, art: 'bear', color: 'pink', images: [] };
    const v6 = br.ready; // database/migrations/009_catalog_v6.sql applied: brands, specifications, photo descriptions
    const specsText = (p.specs || []).map(([k, v]) => `${k}: ${v}`).join('\n');
    let pending = []; // photos chosen before the product exists
    main().innerHTML = top(id ? 'Edit product' : 'Add product', `<a class="btn ghost" href="#/products">← Products</a>${id ? `<a class="btn ghost" href="/p/${esc(p.slug)}" target="_blank" rel="noopener">View in store ↗</a>` : ''}`) + `
      <form id="prf" novalidate><div class="grid2"><div>
        <div class="card"><div id="perr"></div>
          <div class="f"><label for="pn">Product name</label><input id="pn" name="name" required maxlength="140" value="${esc(p.name)}"></div>
          <div class="f"><label for="pd">Description</label><textarea id="pd" name="description" maxlength="4000" placeholder="What is it, what's in the box, size, batteries needed...">${esc(p.description)}</textarea></div>
          <div class="row"><div class="f"><label for="pp">Price (Rs)</label><input id="pp" name="price" type="number" min="0" required value="${esc(p.price)}"></div>
            <div class="f"><label for="pc">Was price (Rs)</label><input id="pc" name="compare_at" type="number" min="0" value="${esc(p.compare_at ?? '')}"><span class="hint">Optional. Shows the item as on sale.</span></div>
            <div class="f"><label for="ps">Stock</label><input id="ps" name="stock" type="number" min="0" value="${esc(p.stock)}"></div>
            <div class="f"><label for="pk">SKU / code</label><input id="pk" name="sku" maxlength="60" value="${esc(p.sku)}"></div></div>
        </div>
        <div class="card"><h2 style="margin-bottom:8px">Photos</h2><p class="muted" style="margin:0 0 8px">The first photo is the main one. Square photos on a white or plain background look best. JPG, PNG or WebP, up to 10 MB each.</p>
          <div class="imgs" id="imgs"></div>
          <label class="drop" id="drop">📷 Drop photos here or <u>choose files</u><input type="file" id="pfile" accept="image/*" multiple hidden></label>
          <p class="hint muted" style="font-size:13px">No photo yet? The store shows the cartoon picture chosen on the right.${v6 ? ' Under each photo, describe what it shows (for blind visitors and search engines).' : ''}</p></div>
        ${v6 ? `<div class="card"><h2 style="margin-bottom:8px">Product page details</h2>
          <div class="row"><div class="f"><label for="pbr">Brand</label><select id="pbr" name="brand_id"><option value="">No brand</option>${opts(br.items.map((x) => [x.id, x.name]), p.brand_id)}</select><span class="hint"><a href="#/brands/new">Add a brand</a></span></div>
            <div class="f"><label for="psub">Type (subcategory)</label><input id="psub" name="subcategory" maxlength="80" value="${esc(p.subcategory ? p.subcategory.name : '')}" placeholder="e.g. Building blocks"><span class="hint">Groups toys inside the category (menu and filters).</span></div></div>
          <div class="f"><label for="pfe">Key features</label><textarea id="pfe" name="features" maxlength="2000" style="min-height:90px" placeholder="One per line, e.g.&#10;No batteries needed&#10;Wooden pieces">${esc((p.features || []).join('\n'))}</textarea></div>
          <div class="f"><label for="psp">Specifications</label><textarea id="psp" name="specs" maxlength="3000" style="min-height:90px" placeholder="One per line as Label: value, e.g.&#10;Material: Wood&#10;Batteries: 2 x AA (not included)">${esc(specsText)}</textarea></div>
          <div class="f"><label for="ptg">Search words</label><input id="ptg" name="tags" maxlength="400" value="${esc(p.tags || '')}" placeholder="comma separated, e.g. stem, robot, coding"><span class="hint">Extra words customers might search for.</span></div>
          <details><summary class="muted" style="cursor:pointer">Search engine title and description (optional)</summary>
            <div class="f"><label for="pst">Title</label><input id="pst" name="seo_title" maxlength="160" value="${esc(p.seo ? p.seo.title : '')}" placeholder="empty = product name | Zeekaboo"></div>
            <div class="f"><label for="psd">Description</label><textarea id="psd" name="seo_description" maxlength="320" style="min-height:70px" placeholder="empty = from the description">${esc(p.seo ? p.seo.description : '')}</textarea></div></details>
        </div>` : ''}
      </div><div>
        <div class="card">
          <div class="f"><label class="lbl" style="display:flex;justify-content:space-between;align-items:center">Show in store <span class="switch"><input type="checkbox" name="active"${p.active ? ' checked' : ''} aria-label="Show in store"><span></span></span></label></div>
          <div class="f"><label class="lbl" style="display:flex;justify-content:space-between;align-items:center">Top pick (home page) <span class="switch"><input type="checkbox" name="featured"${p.featured ? ' checked' : ''} aria-label="Top pick"><span></span></span></label></div>
          <div class="f"><label for="pcat">Category</label><select id="pcat" name="category_id"><option value="">No category</option>${opts(cats.map((c) => [c.id, c.name]), p.category_id)}</select></div>
          <div class="f"><span class="lbl">Ages</span><div class="checks">${AGES.map((a) => `<label><input type="checkbox" name="ages" value="${a}"${p.ages.includes(a) ? ' checked' : ''}>${a} yrs</label>`).join('')}</div></div>
          <div class="f"><label for="pb">Badge</label><select id="pb" name="badge">${opts([['', 'None'], ['New', 'New'], ['Sale', 'Sale'], ['Best seller', 'Best seller'], ['Gift idea', 'Gift idea']], p.badge)}</select></div>
        </div>
        <div class="card"><h2 style="margin-bottom:8px">Cartoon picture</h2>
          <div style="display:flex;gap:12px;align-items:center"><div class="preview" id="prev"></div><div style="flex:1">
          <div class="f"><label for="part">Picture</label><select id="part" name="art">${opts(ARTS.map((a) => [a, a]), p.art)}</select></div>
          <div class="f"><label for="pcol">Colour</label><select id="pcol" name="color">${opts(COLORS.map((c) => [c, c]), p.color)}</select></div></div></div></div>
        <div class="card" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pink" type="submit" style="flex:1">${id ? 'Save product' : 'Add product'}</button>${id ? '<button class="btn danger" type="button" id="pdel">Delete</button>' : ''}</div>
      </div></div></form>`;
    const prev = () => { $('#prev').style.background = TINT[$('#pcol').value]; $('#prev').innerHTML = art($('#part').value, $('#pcol').value); };
    $('#part').addEventListener('change', prev); $('#pcol').addEventListener('change', prev); prev();
    let images = p.images.slice();
    const drawImgs = () => {
      $('#imgs').innerHTML = images.map((im, i) => `<figure data-id="${im.id}"><img src="${esc(im.small)}" alt="${esc(im.alt || 'Photo ' + (i + 1))}">${v6 ? `<input class="ialt" data-alt value="${esc(im.alt || '')}" maxlength="200" placeholder="What the photo shows" aria-label="Description of photo ${i + 1}">${im.credit ? `<span class="muted icredit" title="${esc(im.credit)}">Photo: ${esc(im.credit.slice(0, 40))}${im.credit.length > 40 ? '...' : ''}</span>` : ''}` : ''}<div class="ia"><button class="btn ghost sm" type="button" data-mv="-1" aria-label="Move left"${i === 0 ? ' disabled' : ''}>←</button><button class="btn ghost sm" type="button" data-rep aria-label="Replace photo" title="Replace photo">↻</button><button class="btn danger sm" type="button" data-del aria-label="Delete photo">✕</button><button class="btn ghost sm" type="button" data-mv="1" aria-label="Move right"${i === images.length - 1 ? ' disabled' : ''}>→</button></div></figure>`).join('')
        + pending.map((f, i) => `<figure><img src="${URL.createObjectURL(f)}" alt=""><div class="ia"><span class="muted" style="font-size:12px">Uploads on save</span><button class="btn danger sm" type="button" data-pdel="${i}" aria-label="Remove">✕</button></div></figure>`).join('');
    };
    drawImgs();
    // photo description: saved when the box is left
    $('#imgs').addEventListener('change', async (e) => {
      const inp = e.target.closest('[data-alt]'); if (!inp) return;
      const imgId = +inp.closest('figure').dataset.id; const im = images.find((x) => x.id === imgId);
      try { await api(`/products/${id}/images/${imgId}`, { method: 'PATCH', body: { alt: inp.value, credit: im ? im.credit || '' : '' } }); if (im) im.alt = inp.value; toast('Photo description saved'); } catch (err) { fail(err); }
    });
    async function upload(files) {
      files = [...files].filter((f) => /^image\//.test(f.type)); if (!files.length) return;
      if (!id) { pending = pending.concat(files); drawImgs(); return; }
      const fd = new FormData(); files.forEach((f) => fd.append('images', f));
      $('#drop').classList.add('on'); $('#drop').firstChild.textContent = '⏳ Uploading… ';
      try { const r = await api(`/products/${id}/images`, { method: 'POST', body: fd }); images = images.concat(r.images); drawImgs(); toast('Photos added'); } catch (e) { fail(e); }
      $('#drop').classList.remove('on'); $('#drop').firstChild.textContent = '📷 Drop photos here or ';
    }
    $('#pfile').addEventListener('change', (e) => { upload(e.target.files); e.target.value = ''; });
    const drop = $('#drop');
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('on'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('on'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('on'); upload(e.dataTransfer.files); });
    $('#imgs').addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pdel) { pending.splice(+b.dataset.pdel, 1); return drawImgs(); }
      const fig = b.closest('figure'); const imgId = +fig.dataset.id; const i = images.findIndex((x) => x.id === imgId);
      if (b.hasAttribute('data-rep')) {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/jpeg,image/png,image/webp';
        inp.addEventListener('change', async () => {
          if (!inp.files[0]) return; const fd = new FormData(); fd.append('image', inp.files[0]);
          try { const r = await api(`/products/${id}/images/${imgId}`, { method: 'PUT', body: fd }); images[i] = r.image; drawImgs(); toast('Photo replaced'); } catch (err) { fail(err); }
        });
        inp.click(); return;
      }
      if (b.hasAttribute('data-del')) { if (!await ask('Delete this photo?')) return; try { await api(`/products/${id}/images/${imgId}`, { method: 'DELETE' }); images.splice(i, 1); drawImgs(); toast('Photo deleted'); } catch (err) { fail(err); } }
      if (b.dataset.mv) { const j = i + +b.dataset.mv; [images[i], images[j]] = [images[j], images[i]]; drawImgs(); try { await api(`/products/${id}/images/order`, { method: 'PUT', body: { ids: images.map((x) => x.id) } }); } catch (err) { fail(err); } }
    });
    if (id) $('#pdel').addEventListener('click', async () => {
      if (!await ask(`Delete "${p.name}"? This cannot be undone. Past orders keep their details.`)) return;
      try { await api('/products/' + id, { method: 'DELETE' }); toast('Product deleted'); H.set('#/products'); } catch (e) {
        // the toy is in orders: hiding it is usually better, so deleting needs a second "yes"
        if (e.status === 409) {
          if (await ask(`${e.message}\n\nDelete it anyway?`)) { try { await api('/products/' + id + '?force=1', { method: 'DELETE' }); toast('Product deleted'); H.set('#/products'); } catch (e2) { fail(e2); } }
        } else fail(e);
      }
    });
    $('#prf').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target; const b = f.querySelector('button[type=submit]');
      const body = { name: f.name.value, description: f.description.value, price: f.price.value, compare_at: f.compare_at.value, stock: f.stock.value, sku: f.sku.value,
        category_id: f.category_id.value || null, ages: $$('input[name=ages]:checked', f).map((x) => x.value), badge: f.badge.value, featured: f.featured.checked, active: f.active.checked, art: f.art.value, color: f.color.value };
      if (v6) Object.assign(body, { brand_id: f.brand_id.value || null, subcategory: f.subcategory.value, features: f.features.value, specs: f.specs.value, tags: f.tags.value, seo_title: f.seo_title.value, seo_description: f.seo_description.value });
      if (!body.name.trim()) { $('#perr').innerHTML = '<div class="msg err">Please enter a product name.</div>'; return f.name.focus(); }
      if (body.price === '' || +body.price < 0) { $('#perr').innerHTML = '<div class="msg err">Please enter a price.</div>'; return f.price.focus(); }
      if (body.compare_at !== '' && +body.compare_at <= +body.price) { $('#perr').innerHTML = '<div class="msg err">"Was price" must be higher than the price, or leave it empty.</div>'; return f.compare_at.focus(); }
      b.disabled = true; $('#perr').innerHTML = '';
      try {
        if (id) { await api('/products/' + id, { method: 'PUT', body }); toast('Product saved'); route(); }
        else {
          const r = await api('/products', { method: 'POST', body });
          if (pending.length) { const fd = new FormData(); pending.forEach((x) => fd.append('images', x)); b.textContent = 'Uploading photos…'; await api(`/products/${r.id}/images`, { method: 'POST', body: fd }).catch(fail); }
          toast('Product added'); H.set('#/products/' + r.id);
        }
      } catch (err) { $('#perr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; b.disabled = false; window.scrollTo(0, 0); }
    });
  }

  // ---------- Import many products (CSV) and their photos (named by SKU) ----------
  // CSV columns (first row = names; only sku, name, price and stock are needed for new products):
  //   sku, name, category, price, was_price, stock, ages, description, badge, top_pick, show
  //   and (after database/migrations/009_catalog_v6.sql) subcategory, brand, features, specs, tags, seo_title, seo_description
  const COLS = ['sku', 'name', 'category', 'price', 'was_price', 'stock', 'ages', 'description', 'badge', 'top_pick', 'show',
    'subcategory', 'brand', 'features', 'specs', 'tags', 'seo_title', 'seo_description'];
  // Reads CSV text (commas or semicolons, "quoted, values" and line breaks inside quotes) into rows of cells
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const first = text.split(/\r?\n/)[0] || '';
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : (first.includes('\t') && !first.includes(',') ? '\t' : ',');
    const rows = []; let row = []; let cell = ''; let q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
      if (ch === '"') q = true;
      else if (ch === sep) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim() !== ''));
  }
  const keyOf = (h) => { const k = String(h).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); return ({ product: 'name', product_name: 'name', title: 'name', was: 'was_price', compare_at: 'was_price', old_price: 'was_price', quantity: 'stock', qty: 'stock', age: 'ages', featured: 'top_pick', active: 'show', visible: 'show' })[k] || k; };
  // split into batches of at most 100 rows and ~200 KB, so each request stays small
  function batches(rows) {
    const out = []; let cur = []; let size = 0;
    for (const r of rows) { const n = JSON.stringify(r).length; if (cur.length && (cur.length >= 100 || size + n > 200000)) { out.push(cur); cur = []; size = 0; } cur.push(r); size += n; }
    if (cur.length) out.push(cur);
    return out;
  }

  async function productImport() {
    const cats = await loadCats();
    main().innerHTML = top('Import products', '<a class="btn ghost" href="#/products">← Products</a>') + `<div class="grid2">
      <div class="card"><h2 style="margin-bottom:6px">1. Product list (CSV)</h2>
        <p class="hint" style="margin:0 0 10px">Make your list in Excel or Google Sheets and save it as <b>CSV</b>. The first row holds the column names:<br>
        <code>${COLS.join(', ')}</code><br>
        New products need at least <b>sku, name, price</b> and <b>stock</b>. A row with an SKU that already exists <b>updates</b> that product (empty cells keep the current value). Nothing is ever deleted.<br>
        <b>category</b>: ${cats.map((c) => esc(c.name)).join(' · ') || 'add categories first'} · <b>ages</b>: 0-2, 3-5, 6-8, 9+ (several with commas) · <b>badge</b>: New, Sale, Best seller, Gift idea or empty · <b>top_pick</b> / <b>show</b>: yes or no · <b>was_price</b>: only if the toy really had a higher price before.<br>
        Optional: <b>subcategory</b> (e.g. Building blocks) · <b>brand</b> (a new brand name is added to Admin → Brands) · <b>features</b> separated by | · <b>specs</b> as Label: value separated by | · <b>tags</b> · <b>seo_title</b> · <b>seo_description</b>.
        The starter catalogue in <code>database/catalog/catalog.csv</code> uses these columns.</p>
        <p style="margin:0 0 12px"><button class="btn ghost sm" type="button" id="tplBtn">Download an empty template</button></p>
        <div class="f"><label for="csvFile">CSV file</label><input id="csvFile" type="file" accept=".csv,text/csv,.txt"></div>
        <div id="csvOut"></div></div>
      <div class="card"><h2 style="margin-bottom:6px">2. Photos (named by SKU)</h2>
        <p class="hint" style="margin:0 0 10px">Import the product list first. Then name each photo after the product's SKU: <code>ZK-101.jpg</code> is the main photo, <code>ZK-101-2.jpg</code>, <code>ZK-101-3.jpg</code> … the next ones (3–5 photos per product look best; up to 12). JPG, PNG or WebP, square photos on a plain background work best. You can select hundreds of photos at once – they are uploaded a few at a time.</p>
        <div class="f"><label for="imgFiles">Photos</label><input id="imgFiles" type="file" accept="image/jpeg,image/png,image/webp" multiple></div>
        <div id="imgOut"></div></div></div>`;

    $('#tplBtn').addEventListener('click', () => {
      const blob = new Blob(['﻿' + COLS.join(',') + '\n'], { type: 'text/csv' });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'zeekaboo-products-template.csv' });
      document.body.appendChild(a); a.click(); a.remove();
    });

    let rows = [];
    const table = (res) => `<div class="tbl" style="max-height:320px;overflow:auto;margin-top:10px"><table><thead><tr><th>Row</th><th>SKU</th><th>Result</th></tr></thead><tbody>${res.map((r) => `<tr><td>${r.line}</td><td>${esc(r.sku || '')}</td><td>${r.action === 'error' ? `<span class="pill cancelled">Problem</span> ${esc(r.message)}` : `<span class="pill ${r.action.startsWith('create') ? 'delivered' : 'confirmed'}">${{ create: 'Will be added', update: 'Will be updated', created: 'Added', updated: 'Updated' }[r.action]}</span> ${esc(r.name || '')}`}</td></tr>`).join('')}</tbody></table></div>`;
    async function send(dryRun) {
      const out = $('#csvOut'); const all = []; const parts = batches(rows);
      for (const [i, b] of parts.entries()) {
        out.innerHTML = `<p class="muted">${dryRun ? 'Checking' : 'Saving'}… ${i * 100} of ${rows.length}</p>`;
        try { all.push(...(await api('/products/import', { method: 'POST', body: { rows: b, dryRun } })).results); } catch (err) { out.innerHTML = `<div class="msg err">${esc(err.message)}</div>` + table(all); return; }
      }
      const bad = all.filter((r) => r.action === 'error').length; const good = all.length - bad;
      if (dryRun) {
        out.innerHTML = `<div class="msg ${bad ? 'warn' : 'ok'}" style="margin-top:10px">${good} ${good === 1 ? 'row is' : 'rows are'} ready${bad ? `, ${bad} with problems (fix them in your file and choose it again, or import only the good rows)` : ''}.</div>
          ${good ? `<button class="btn pink" type="button" id="doImport" style="margin-top:10px">Import ${good} ${good === 1 ? 'product' : 'products'}</button>` : ''}` + table(all);
        const d = $('#doImport'); if (d) d.addEventListener('click', () => { const okLines = new Set(all.filter((r) => r.action !== 'error').map((r) => r.line)); rows = rows.filter((r) => okLines.has(r._line)); send(false); });
      } else {
        out.innerHTML = `<div class="msg ok" style="margin-top:10px">Done: ${all.filter((r) => r.action === 'created').length} added, ${all.filter((r) => r.action === 'updated').length} updated${bad ? `, ${bad} skipped` : ''}. Now upload the photos on the right.</div>` + table(all);
        toast('Products imported');
      }
    }
    $('#csvFile').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 5 * 1024 * 1024) { $('#csvOut').innerHTML = '<div class="msg err">The file is larger than 5 MB.</div>'; return; }
      const grid = parseCSV(await f.text());
      if (grid.length < 2) { $('#csvOut').innerHTML = '<div class="msg err">The file needs a first row with column names and at least one product row.</div>'; return; }
      const heads = grid[0].map(keyOf);
      if (!heads.includes('sku')) { $('#csvOut').innerHTML = `<div class="msg err">No "sku" column found. The first row must hold the column names: ${COLS.join(', ')}.</div>`; return; }
      rows = grid.slice(1).map((r, i) => { const o = { _line: i + 2 }; heads.forEach((h, j) => { if (COLS.includes(h)) o[h] = (r[j] || '').trim(); }); return o; });
      if (rows.length > 5000) { $('#csvOut').innerHTML = '<div class="msg err">Up to 5,000 products per file, please split the file.</div>'; return; }
      send(true);
    });

    $('#imgFiles').addEventListener('change', async (e) => {
      const files = [...e.target.files]; if (!files.length) return;
      const out = $('#imgOut'); const res = []; const input = e.target; input.disabled = true;
      // main photos (no -2, -3 … number) first, so each product's first photo is its main one
      files.sort((a, b) => (/[-_ ]\d{1,2}\.[a-z0-9]+$/i.test(a.name) ? 1 : 0) - (/[-_ ]\d{1,2}\.[a-z0-9]+$/i.test(b.name) ? 1 : 0) || a.name.localeCompare(b.name, undefined, { numeric: true }));
      for (let i = 0; i < files.length; i += 4) {
        out.innerHTML = `<p class="muted">Uploading… ${i} of ${files.length} photos</p><div class="bar"><span style="width:${Math.round(i / files.length * 100)}%"></span></div>`;
        const fd = new FormData(); files.slice(i, i + 4).forEach((f) => fd.append('images', f));
        try { res.push(...(await api('/products/images-by-sku', { method: 'POST', body: fd })).results); } catch (err) { files.slice(i, i + 4).forEach((f) => res.push({ file: f.name, ok: false, message: err.message })); if (/too many/i.test(err.message)) break; }
      }
      const bad = res.filter((r) => !r.ok);
      out.innerHTML = `<div class="msg ${bad.length ? 'warn' : 'ok'}" style="margin-top:10px">${res.length - bad.length} of ${files.length} photos added to products.${bad.length ? ' Not added:' : ''}</div>${bad.length ? `<ul class="muted" style="max-height:240px;overflow:auto">${bad.map((r) => `<li>${esc(r.file)} – ${esc(r.message)}</li>`).join('')}</ul>` : ''}`;
      input.disabled = false; input.value = '';
    });
  }

  Object.assign(K.views, { products, productForm, productImport, parseCSV });
})(window.ZKA);
