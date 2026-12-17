/* Zeekaboo admin panel – Brands: list, add, edit and delete brands, and their logos.
   Brands appear on product pages, in the shop's brand filter, on /brand/<link-name> and in "Shop by brand" on the home
   page. Needs the database update database/migrations/009_catalog_v6.sql. */
(function (K) {
  'use strict';
  const { $, esc, H, ask, api, toast, fail, main, top } = K;
  const route = () => K.route();

  async function brands(editId) {
    const d = await api('/brands');
    if (!d.ready) {
      main().innerHTML = top('Brands') + '<div class="card"><div class="msg warn">Brands need a small database update. Open Neon → SQL Editor, paste the file <b>database/migrations/009_catalog_v6.sql</b> and click Run (it only adds new tables and columns), then reload this page.</div></div>';
      return;
    }
    const items = d.items;
    const b = editId === 'new' ? { name: '', slug: '', description: '', featured: false, position: items.length, active: true, logo: '' } : items.find((x) => String(x.id) === String(editId));
    main().innerHTML = top('Brands', '<a class="btn pink" href="#/brands/new">+ Add brand</a>') + `<div class="grid2"><div class="card">${items.length ? `<div class="tbl"><table><thead><tr><th></th><th>Brand</th><th>Products</th><th>Home page</th><th>Shown</th><th></th></tr></thead><tbody>
      ${items.map((x) => `<tr><td><div class="th">${x.logo ? `<img src="${esc(x.logo)}" alt="">` : '🏷️'}</div></td><td><b>${esc(x.name)}</b><br><span class="muted">/brand/${esc(x.slug)}</span></td><td><a href="#/products?brand=${x.id}">${x.product_count}</a></td><td>${x.featured ? 'Yes' : '–'}</td><td>${x.active ? 'Yes' : 'No'}</td><td><a class="btn ghost sm" href="#/brands/${x.id}">Edit</a></td></tr>`).join('')}</tbody></table></div>`
      : '<p class="muted">No brands yet. Add the makers of the toys you sell, then choose the brand on each product (or add a "brand" column to your product CSV).</p>'}</div>
      <div>${b ? `<form class="card" id="bf"><h2 style="margin-bottom:10px">${editId === 'new' ? 'New brand' : 'Edit brand'}</h2><div id="berr"></div>
        <div class="f"><label for="bn">Name</label><input id="bn" name="name" required maxlength="100" value="${esc(b.name)}"></div>
        <div class="f"><label for="bs">Link name</label><input id="bs" name="slug" maxlength="100" value="${esc(b.slug)}" placeholder="made from the name"><span class="hint">Used in the address, e.g. /brand/little-builders</span></div>
        <div class="f"><label for="bd">Short description</label><textarea id="bd" name="description" maxlength="600" style="min-height:70px">${esc(b.description)}</textarea></div>
        ${editId !== 'new' ? `<div class="f"><span class="lbl">Logo (optional)</span><div class="catimg">${b.logo ? `<img src="${esc(b.logo)}" alt="">` : '<span class="muted">No logo – the name is shown.</span>'}<label class="btn ghost sm">${b.logo ? 'Replace logo' : 'Choose logo'}<input type="file" id="blogo" accept="image/jpeg,image/png,image/webp" hidden></label></div><span class="hint">Only upload logos you are allowed to use (usually from the brand or your supplier).</span></div>` : '<p class="muted" style="margin:0 0 12px">Save the brand first, then you can add a logo.</p>'}
        <div class="row"><div class="f"><label for="bp">Order</label><input id="bp" name="position" type="number" value="${esc(b.position)}"></div>
          <div class="f"><span class="lbl">On the home page</span><label class="switch"><input type="checkbox" name="featured"${b.featured ? ' checked' : ''} aria-label="Show on the home page"><span></span></label></div>
          <div class="f"><span class="lbl">Shown in store</span><label class="switch"><input type="checkbox" name="active"${b.active ? ' checked' : ''} aria-label="Shown in store"><span></span></label></div></div>
        <div style="display:flex;gap:8px"><button class="btn pink" type="submit" style="flex:1">Save</button>${editId !== 'new' ? '<button class="btn danger" type="button" id="bdel">Delete</button>' : ''}</div></form>` : '<div class="card muted">Choose a brand to edit, or add a new one.</div>'}</div></div>`;
    if (!b) return;
    $('#bf').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      const body = { name: f.name.value, slug: f.slug.value, description: f.description.value, position: f.position.value, featured: f.featured.checked, active: f.active.checked };
      if (body.name.trim().length < 2) { $('#berr').innerHTML = '<div class="msg err">Please enter the brand name.</div>'; return f.name.focus(); }
      try { if (editId === 'new') await api('/brands', { method: 'POST', body }); else await api('/brands/' + editId, { method: 'PUT', body }); toast('Brand saved'); H.set('#/brands'); if (editId !== 'new') route(); } catch (err) { $('#berr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    });
    if ($('#blogo')) $('#blogo').addEventListener('change', async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const fd = new FormData(); fd.append('image', file);
      try { await api(`/brands/${editId}/logo`, { method: 'POST', body: fd }); toast('Logo saved'); route(); } catch (err) { fail(err); }
    });
    const del = $('#bdel');
    if (del) del.addEventListener('click', async () => { if (!await ask(`Delete "${b.name}"? Its ${b.product_count} products stay, with no brand.`)) return; try { await api('/brands/' + editId, { method: 'DELETE' }); toast('Brand deleted'); H.set('#/brands'); } catch (err) { fail(err); } });
  }

  Object.assign(K.views, { brands });
})(window.ZKA);
