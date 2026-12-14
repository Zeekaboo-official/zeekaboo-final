/* Zeekaboo admin panel – Categories: list, add, edit and delete categories. */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, pager, loadCats, qsHash } = K;
  const route = () => K.route();

  // ---------- categories ----------
  async function categories(editId) {
    const items = await loadCats();
    const c = editId === 'new' ? { name: '', slug: '', description: '', art: 'blocks', color: 'pink', extra_art: [['ball', 'teal'], ['duck', 'gold']], position: items.length, active: true } : items.find((x) => String(x.id) === String(editId));
    main().innerHTML = top('Categories', '<a class="btn pink" href="#/categories/new">+ Add category</a>') + `<div class="grid2"><div class="card"><div class="tbl"><table><thead><tr><th></th><th>Name</th><th>Products</th><th>Order</th><th>Shown</th><th></th></tr></thead><tbody>
      ${items.map((x) => `<tr><td><div class="th" style="background:${TINT[x.color]}">${x.image ? `<img src="${esc(x.image)}" alt="">` : art(x.art, x.color)}</div></td><td><b>${esc(x.name)}</b><br><span class="muted">/c/${esc(x.slug)}</span></td><td>${x.product_count}</td><td>${x.position}</td><td>${x.active ? 'Yes' : 'No'}</td><td><a class="btn ghost sm" href="#/categories/${x.id}">Edit</a></td></tr>`).join('')}</tbody></table></div></div>
      <div>${c ? `<form class="card" id="cf"><h2 style="margin-bottom:10px">${editId === 'new' ? 'New category' : 'Edit category'}</h2><div id="cerr"></div>
        <div class="f"><label for="cn">Name</label><input id="cn" name="name" required maxlength="80" value="${esc(c.name)}"></div>
        <div class="f"><label for="cs">Link name</label><input id="cs" name="slug" maxlength="80" value="${esc(c.slug)}" placeholder="made from the name"><span class="hint">Used in the address, e.g. /c/soft-toys</span></div>
        <div class="f"><label for="cd">Short description</label><textarea id="cd" name="description" maxlength="300" style="min-height:70px">${esc(c.description)}</textarea></div>
        <div style="display:flex;gap:12px;align-items:center"><div class="preview" id="cprev" style="width:96px;height:96px"></div><div class="row" style="flex:1">
          <div class="f"><label for="ca">Picture</label><select id="ca" name="art">${opts(ARTS.map((a) => [a, a]), c.art)}</select></div>
          <div class="f"><label for="cc">Colour</label><select id="cc" name="color">${opts(COLORS.map((x) => [x, x]), c.color)}</select></div></div></div>
        ${editId !== 'new' ? `<div class="f"><span class="lbl">Photo (optional)</span><div class="catimg">${c.image ? `<img src="${esc(c.image)}" alt="">` : '<span class="muted">No photo – the cartoon picture is used.</span>'}<label class="btn ghost sm">${c.image ? 'Replace photo' : 'Choose photo'}<input type="file" id="cimg" accept="image/jpeg,image/png,image/webp" hidden></label>${c.image ? '<button class="btn danger sm" type="button" id="cimgdel">Remove photo</button>' : ''}</div><span class="hint">Shown on the home page category tile instead of the cartoon. Square photos work best.</span></div>` : '<p class="muted" style="margin:0 0 12px">Save the category first, then you can add a photo.</p>'}
        <div class="row">${[0, 1].map((i) => { const ex = (c.extra_art || [])[i] || ['ball', 'teal']; return `<div class="f"><label>Side picture ${i + 1}</label><select name="ex${i}a">${opts(ARTS.map((a) => [a, a]), ex[0])}</select><select name="ex${i}c">${opts(COLORS.map((x) => [x, x]), ex[1])}</select></div>`; }).join('')}</div>
        <div class="row"><div class="f"><label for="cp">Order</label><input id="cp" name="position" type="number" value="${esc(c.position)}"></div>
          <div class="f"><span class="lbl">Shown in store</span><label class="switch"><input type="checkbox" name="active"${c.active ? ' checked' : ''} aria-label="Shown in store"><span></span></label></div></div>
        <div style="display:flex;gap:8px"><button class="btn pink" type="submit" style="flex:1">Save</button>${editId !== 'new' ? '<button class="btn danger" type="button" id="cdel">Delete</button>' : ''}</div></form>` : '<div class="card muted">Choose a category to edit, or add a new one.</div>'}</div></div>`;
    if (!c) return;
    const cp = () => { $('#cprev').style.background = TINT[$('#cc').value]; $('#cprev').innerHTML = art($('#ca').value, $('#cc').value); };
    $('#ca').addEventListener('change', cp); $('#cc').addEventListener('change', cp); cp();
    $('#cf').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      const body = { name: f.name.value, slug: f.slug.value, description: f.description.value, art: f.art.value, color: f.color.value, extra_art: [[f.ex0a.value, f.ex0c.value], [f.ex1a.value, f.ex1c.value]], position: f.position.value, active: f.active.checked };
      try { if (editId === 'new') await api('/categories', { method: 'POST', body }); else await api('/categories/' + editId, { method: 'PUT', body }); toast('Category saved'); H.set('#/categories'); if (editId !== 'new') route(); } catch (err) { $('#cerr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    });
    if ($('#cimg')) $('#cimg').addEventListener('change', async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const fd = new FormData(); fd.append('image', file);
      try { await api(`/categories/${editId}/image`, { method: 'POST', body: fd }); toast('Photo saved'); route(); } catch (err) { fail(err); }
    });
    if ($('#cimgdel')) $('#cimgdel').addEventListener('click', async () => {
      if (!await ask('Remove this photo? The cartoon picture will be shown again.')) return;
      try { await api(`/categories/${editId}/image`, { method: 'DELETE' }); toast('Photo removed'); route(); } catch (err) { fail(err); }
    });
    const del = $('#cdel');
    if (del) del.addEventListener('click', async () => { if (!await ask(`Delete "${c.name}"? Its ${c.product_count} products stay, with no category.`)) return; try { await api('/categories/' + editId, { method: 'DELETE' }); toast('Category deleted'); H.set('#/categories'); } catch (e) { fail(e); } });
  }

  Object.assign(K.views, { categories });
})(window.ZKA);
