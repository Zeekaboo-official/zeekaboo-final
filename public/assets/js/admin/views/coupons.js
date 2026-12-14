/* Zeekaboo admin panel – Discount codes: list, add, edit and delete codes. */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, pager, loadCats, qsHash } = K;
  const route = () => K.route();

  // ---------- coupons ----------
  async function coupons(editId) {
    const { items } = await api('/coupons');
    const toLocal = (d) => (d ? new Date(new Date(d).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
    const c = editId === 'new' ? { code: '', type: 'percent', value: 10, min_order: 0, max_uses: '', starts_at: null, ends_at: null, active: true } : items.find((x) => String(x.id) === String(editId));
    main().innerHTML = top('Discount codes', '<a class="btn pink" href="#/coupons/new">+ Add code</a>') + `<div class="grid2"><div class="card">${items.length ? `<div class="tbl"><table><thead><tr><th>Code</th><th>Discount</th><th>Used</th><th>Ends</th><th></th></tr></thead><tbody>
      ${items.map((x) => `<tr><td><b>${esc(x.code)}</b> ${x.active ? '' : '<span class="pill">Off</span>'}</td><td>${x.type === 'percent' ? x.value + '%' : rs(x.value)}${x.min_order ? `<br><span class="muted">min ${rs(x.min_order)}</span>` : ''}</td><td>${x.used}${x.max_uses ? ' / ' + x.max_uses : ''}</td><td class="muted">${x.ends_at ? dt(x.ends_at) : '—'}</td><td><a class="btn ghost sm" href="#/coupons/${x.id}">Edit</a></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No discount codes yet.</p>'}</div>
      <div>${c ? `<form class="card" id="kf"><h2 style="margin-bottom:10px">${editId === 'new' ? 'New code' : 'Edit code'}</h2><div id="kerr"></div>
        <div class="f"><label for="kc">Code</label><input id="kc" name="code" required maxlength="40" value="${esc(c.code)}" style="text-transform:uppercase" placeholder="EID10"></div>
        <div class="row"><div class="f"><label for="kt">Type</label><select id="kt" name="type">${opts([['percent', 'Percent off'], ['fixed', 'Rupees off']], c.type)}</select></div>
          <div class="f"><label for="kv">Value</label><input id="kv" name="value" type="number" min="1" value="${esc(c.value)}"></div></div>
        <div class="row"><div class="f"><label for="km">Minimum order (Rs)</label><input id="km" name="min_order" type="number" min="0" value="${esc(c.min_order)}"></div>
          <div class="f"><label for="ku">Max uses</label><input id="ku" name="max_uses" type="number" min="1" value="${esc(c.max_uses ?? '')}" placeholder="No limit"></div></div>
        <div class="row"><div class="f"><label for="ks">Starts</label><input id="ks" name="starts_at" type="datetime-local" value="${toLocal(c.starts_at)}"></div>
          <div class="f"><label for="ke">Ends</label><input id="ke" name="ends_at" type="datetime-local" value="${toLocal(c.ends_at)}"></div></div>
        <div class="f"><span class="lbl">Active</span><label class="switch"><input type="checkbox" name="active"${c.active ? ' checked' : ''} aria-label="Active"><span></span></label></div>
        <div style="display:flex;gap:8px"><button class="btn pink" type="submit" style="flex:1">Save</button>${editId !== 'new' ? '<button class="btn danger" type="button" id="kdel">Delete</button>' : ''}</div></form>` : '<div class="card muted">Choose a code to edit, or add a new one.</div>'}</div></div>`;
    if (!c) return;
    $('#kf').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      const body = { code: f.code.value, type: f.type.value, value: f.value.value, min_order: f.min_order.value, max_uses: f.max_uses.value, starts_at: f.starts_at.value ? new Date(f.starts_at.value).toISOString() : '', ends_at: f.ends_at.value ? new Date(f.ends_at.value).toISOString() : '', active: f.active.checked };
      try { if (editId === 'new') await api('/coupons', { method: 'POST', body }); else await api('/coupons/' + editId, { method: 'PUT', body }); toast('Code saved'); H.set('#/coupons'); } catch (err) { $('#kerr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    });
    const del = $('#kdel'); if (del) del.addEventListener('click', async () => { if (!await ask('Delete this code?')) return; try { await api('/coupons/' + editId, { method: 'DELETE' }); toast('Code deleted'); H.set('#/coupons'); } catch (e) { fail(e); } });
  }

  Object.assign(K.views, { coupons });
})(window.ZKA);
