/* Zeekaboo admin panel – Products: product list (filters, quick stock edit, show/hide) and the add/edit product form with photos. */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, pager, loadCats, qsHash } = K;
  const route = () => K.route();

  // ---------- products ----------

  async function products() {
    const q = qsHash(); const page = +(q.get('page') || 1);
    const [d, cats] = await Promise.all([api('/products?' + q.toString()), loadCats()]);
    main().innerHTML = top('Products', '<a class="btn pink" href="#/products/new">+ Add product</a>') + `<div class="card">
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
    const cats = await loadCats();
    const p = id ? await api('/products/' + id) : { name: '', description: '', category_id: cats[0] ? cats[0].id : '', ages: [], price: '', compare_at: '', stock: 10, sku: '', badge: '', featured: false, active: true, art: 'bear', color: 'pink', images: [] };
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
          <p class="hint muted" style="font-size:13px">No photo yet? The store shows the cartoon picture chosen on the right.</p></div>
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
      $('#imgs').innerHTML = images.map((im, i) => `<figure data-id="${im.id}"><img src="${esc(im.small)}" alt="Photo ${i + 1}"><div class="ia"><button class="btn ghost sm" type="button" data-mv="-1" aria-label="Move left"${i === 0 ? ' disabled' : ''}>←</button><button class="btn ghost sm" type="button" data-rep aria-label="Replace photo" title="Replace photo">↻</button><button class="btn danger sm" type="button" data-del aria-label="Delete photo">✕</button><button class="btn ghost sm" type="button" data-mv="1" aria-label="Move right"${i === images.length - 1 ? ' disabled' : ''}>→</button></div></figure>`).join('')
        + pending.map((f, i) => `<figure><img src="${URL.createObjectURL(f)}" alt=""><div class="ia"><span class="muted" style="font-size:12px">Uploads on save</span><button class="btn danger sm" type="button" data-pdel="${i}" aria-label="Remove">✕</button></div></figure>`).join('');
    };
    drawImgs();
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
    if (id) $('#pdel').addEventListener('click', async () => { if (!await ask(`Delete "${p.name}"? This cannot be undone. Past orders keep their details.`)) return; try { await api('/products/' + id, { method: 'DELETE' }); toast('Product deleted'); H.set('#/products'); } catch (e) { fail(e); } });
    $('#prf').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target; const b = f.querySelector('button[type=submit]');
      const body = { name: f.name.value, description: f.description.value, price: f.price.value, compare_at: f.compare_at.value, stock: f.stock.value, sku: f.sku.value,
        category_id: f.category_id.value || null, ages: $$('input[name=ages]:checked', f).map((x) => x.value), badge: f.badge.value, featured: f.featured.checked, active: f.active.checked, art: f.art.value, color: f.color.value };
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

  Object.assign(K.views, { products, productForm });
})(window.ZKA);
