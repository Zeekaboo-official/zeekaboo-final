/* Zeekaboo admin panel – Inventory: stock levels, adding/removing stock with a reason, and the stock history.
   Stock is also taken automatically when an order is placed and returned when an order is cancelled. */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, H, api, toast, fail, main, top, pager, qsHash } = K;

  const REASON = { order: 'Order', cancel: 'Order cancelled', refund: 'Refund – returned to stock', restock: 'Stock received', adjustment: 'Correction', damaged: 'Damaged / lost', return: 'Customer return', initial: 'Opening stock' };

  async function inventory() {
    const q = qsHash(); const page = +(q.get('page') || 1);
    const [d, mv] = await Promise.all([api('/inventory?' + q.toString()), api('/inventory/movements')]);
    const s = d.summary;
    main().innerHTML = top('Inventory', '<a class="btn ghost" href="#/products">Products</a>') + `
      <div class="stats"><div class="stat"><span>Units in stock</span><b>${Number(s.units).toLocaleString('en-US')}</b><span>all products</span></div>
        <div class="stat"><span>Stock value</span><b>${rs(s.value)}</b><span>at selling price</span></div>
        <div class="stat"><span>Low stock</span><b>${s.low || 0}</b><span><a href="#/inventory?stock=low">${d.lowStockAlert} or fewer left</a></span></div>
        <div class="stat"><span>Sold out</span><b>${s.out_of_stock || 0}</b><span><a href="#/inventory?stock=out">see products</a></span></div></div>
      <div class="card">
      <form class="filters" id="if"><input name="q" placeholder="Search name or SKU" value="${esc(q.get('q'))}">
        <select name="stock"><option value="">All stock levels</option><option value="low"${q.get('stock') === 'low' ? ' selected' : ''}>Low stock</option><option value="out"${q.get('stock') === 'out' ? ' selected' : ''}>Sold out</option></select>
        <button class="btn" type="submit">Filter</button>${[...q].length ? '<a class="btn ghost" href="#/inventory">Clear</a>' : ''}</form>
      ${d.items.length ? `<div class="tbl"><table><thead><tr><th>Product</th><th>In stock</th><th>In open orders</th><th>Add or remove stock</th></tr></thead><tbody>
        ${d.items.map((p) => `<tr data-id="${p.id}"><td><a href="#/products/${p.id}"><b>${esc(p.name)}</b></a><br><span class="muted">${p.sku ? esc(p.sku) + ' · ' : ''}${rs(p.price)}${p.active ? '' : ' · hidden'}</span></td>
          <td><span class="pill ${p.stock === 0 ? 'out' : p.stock <= d.lowStockAlert ? 'pending' : 'in'}">${p.stock === 0 ? 'Sold out' : p.stock}</span></td>
          <td class="muted">${p.reserved || 0}</td>
          <td><form class="adj" data-adj><input type="number" name="change" placeholder="+5 / -2" aria-label="Units to add or remove for ${esc(p.name)}" required>
            <select name="reason" aria-label="Reason"><option value="restock">Stock received</option><option value="adjustment">Correction</option><option value="damaged">Damaged / lost</option><option value="return">Customer return</option></select>
            <button class="btn ghost sm" type="submit">Save</button></form></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No products found.</p>'}
      ${pager(d, page, 'inventory', q)}</div>
      <div class="card"><h2 style="margin-bottom:10px">Stock history</h2>
      ${mv.items.length ? `<div class="tbl"><table><thead><tr><th>When</th><th>Product</th><th>Change</th><th>Stock after</th><th>Reason</th></tr></thead><tbody>
        ${mv.items.map((m) => `<tr><td class="muted">${dt(m.created_at)}</td><td>${esc(m.product)}</td><td class="${m.change_qty > 0 ? 'chg-plus' : 'chg-minus'}">${m.change_qty > 0 ? '+' : ''}${m.change_qty}</td><td>${m.stock_after}</td>
          <td>${esc(REASON[m.reason] || m.reason)}${m.order_number ? ` · <a href="#/orders/${m.order_id}">${esc(m.order_number)}</a>` : ''}${m.note && !m.order_number ? ` · <span class="muted">${esc(m.note)}</span>` : ''}${m.admin ? ` · <span class="muted">${esc(m.admin)}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No stock changes yet.</p>'}</div>`;
    $('#if').addEventListener('submit', (e) => { e.preventDefault(); const p = new URLSearchParams(); new FormData(e.target).forEach((v, k) => { if (v) p.set(k, v); }); H.set('#/inventory' + (p.toString() ? '?' + p : '')); });
    $$('[data-adj]').forEach((f) => f.addEventListener('submit', async (e) => {
      e.preventDefault(); const id = f.closest('tr').dataset.id; const change = parseInt(f.change.value, 10);
      if (!change) return toast('Enter units to add (e.g. 5) or remove (e.g. -2)', true);
      const b = f.querySelector('button'); b.disabled = true;
      try { const r = await api(`/inventory/${id}/adjust`, { method: 'POST', body: { change, reason: f.reason.value } }); toast(`Stock is now ${r.stock}`); K.route(); } catch (err) { fail(err); b.disabled = false; }
    }));
  }

  Object.assign(K.views, { inventory });
})(window.ZKA);
