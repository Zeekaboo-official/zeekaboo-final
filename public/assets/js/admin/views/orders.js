/* Zeekaboo admin panel – Orders: order list with filters and CSV link, and the single order screen (status, payment, notes, print, WhatsApp). */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, pager, loadCats, qsHash } = K;
  const route = () => K.route();

  // ---------- orders ----------
  async function orders() {
    const q = qsHash(); const page = +(q.get('page') || 1);
    const d = await api('/orders?' + q.toString());
    const csv = '/api/admin/orders.csv?' + new URLSearchParams([...q].filter(([k]) => k !== 'page'));
    main().innerHTML = top('Orders', `<a class="btn ghost" href="${esc(csv)}">⬇ Download CSV</a>`) + `<div class="card">
      <form class="filters" id="of"><input name="q" placeholder="Order no, name, phone, city" value="${esc(q.get('q'))}">
        <select name="status"><option value="">All statuses</option>${opts(Object.entries(STATUS), q.get('status'))}</select>
        <select name="payment_status"><option value="">All payments</option>${opts(Object.entries(PAY), q.get('payment_status'))}</select>
        <input type="date" name="from" value="${esc(q.get('from'))}" aria-label="From date"><input type="date" name="to" value="${esc(q.get('to'))}" aria-label="To date">
        <button class="btn" type="submit">Filter</button>${[...q].length ? '<a class="btn ghost" href="#/orders">Clear</a>' : ''}</form>
      ${d.items.length ? `<div class="tbl"><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Date</th></tr></thead><tbody>
        ${d.items.map((o) => `<tr class="click" data-href="#/orders/${o.id}"><td><b>${esc(o.number)}</b></td><td>${esc(o.customer_name)}<br><span class="muted">${esc(o.phone)} · ${esc(o.city)}</span></td><td>${o.items || 0}</td><td><b>${rs(o.total)}</b></td>
          <td>${esc(METHOD[o.payment_method] || o.payment_method)}<br>${pill(o.payment_status, PAY)}</td><td>${pill(o.status, STATUS)}</td><td class="muted">${dt(o.created_at)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No orders found.</p>'}
      ${pager(d, page, 'orders', q)}</div>`;
    $('#of').addEventListener('submit', (e) => { e.preventDefault(); const p = new URLSearchParams(); new FormData(e.target).forEach((v, k) => { if (v) p.set(k, v); }); H.set('#/orders' + (p.toString() ? '?' + p : '')); });
  }


  async function orderDetail(id) {
    const d = await api('/orders/' + id); const o = d.order;
    const phone92 = o.phone.replace(/^0/, '92');
    const waText = `Hi ${o.customer_name}! This is Zeekaboo about your order ${o.number} (${rs(o.total)}).`;
    main().innerHTML = top(`Order ${esc(o.number)}`, `<a class="btn ghost" href="#/orders">← Orders</a><button class="btn ghost" type="button" id="printBtn">🖨 Print invoice</button><a class="btn teal" target="_blank" rel="noopener" href="https://wa.me/${esc(phone92)}?text=${encodeURIComponent(waText)}">WhatsApp customer</a>`) + `
      <div class="invoice"><h1>Invoice – Order ${esc(o.number)}</h1><p>${esc(K.storeName || 'Zeekaboo')} · ${dt(o.created_at)}</p></div>
      <div class="grid2"><div>
        <div class="card"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${pill(o.status, STATUS)} ${pill(o.payment_status, PAY)} <span class="muted">${dt(o.created_at)}</span></div>
          <div class="tbl"><table><thead><tr><th>Item</th><th>Price</th><th>Qty</th><th>Total</th></tr></thead><tbody>
          ${d.items.map((i) => `<tr><td>${i.slug ? `<a href="/p/${esc(i.slug)}" target="_blank" rel="noopener">${esc(i.name)}</a>` : esc(i.name)}${i.product_id ? ` <span class="muted screen-only">(${i.stock ?? 0} in stock)</span>` : ''}</td><td>${rs(i.price)}</td><td>${i.qty}</td><td>${rs(i.price * i.qty)}</td></tr>`).join('')}
          <tr><td colspan="3">Subtotal</td><td>${rs(o.subtotal)}</td></tr>
          ${o.discount ? `<tr><td colspan="3">Discount ${o.coupon_code ? '(' + esc(o.coupon_code) + ')' : ''}</td><td>− ${rs(o.discount)}</td></tr>` : ''}
          <tr><td colspan="3">Delivery</td><td>${o.delivery_fee ? rs(o.delivery_fee) : 'Free'}</td></tr>
          <tr><td colspan="3"><b>Total</b></td><td><b>${rs(o.total)}</b></td></tr></tbody></table></div></div>
        <div class="card"><h2 style="margin-bottom:10px">Customer</h2><dl class="kv"><dt>Name</dt><dd>${esc(o.customer_name)}</dd><dt>Mobile</dt><dd><a href="tel:${esc(o.phone)}">${esc(o.phone)}</a></dd>${o.email ? `<dt>Email</dt><dd><a href="mailto:${esc(o.email)}">${esc(o.email)}</a></dd>` : ''}
          <dt>City</dt><dd>${esc(o.city)}</dd><dt>Address</dt><dd>${esc(o.address)}</dd>${o.notes ? `<dt>Note</dt><dd>${esc(o.notes)}</dd>` : ''}
          <dt>Payment</dt><dd>${esc(d.methodLabel)}${o.payment_ref ? ` · Ref: <b>${esc(o.payment_ref)}</b>` : ''}</dd>
          <dt>Account</dt><dd class="screen-only">${d.customer ? `<a href="#/customers/${d.customer.id}">Registered customer – view profile</a>` : 'Guest checkout'}</dd></dl></div>
        ${d.proofs.length ? `<div class="card no-print"><h2 style="margin-bottom:10px">Payment screenshots</h2><div class="proofs">${d.proofs.map((p) => `<a href="${esc(p.url || `/api/admin/orders/${o.id}/proof/${p.id}`)}" target="_blank" rel="noopener"><img src="${esc(p.url || `/api/admin/orders/${o.id}/proof/${p.id}`)}" alt="Payment screenshot"></a>`).join('')}</div></div>` : ''}
      </div><div class="no-print">
        <div class="card"><h2 style="margin-bottom:10px">Update order</h2><form id="uf">
          <div class="f"><label for="ust">Order status</label><select id="ust" name="status">${opts(Object.entries(STATUS), o.status)}</select><span class="hint">Cancelling puts the stock back automatically.</span></div>
          <div class="f"><label for="upy">Payment</label><select id="upy" name="payment_status">${opts(Object.entries(PAY), o.payment_status)}</select>${o.payment_method === 'bank' && o.payment_status === 'awaiting_verification' ? '<span class="hint">Check your bank/wallet app for this payment, then mark it Paid.</span>' : ''}</div>
          <label class="restock" id="restockBox" hidden><input type="checkbox" name="restock"> Return the items to stock (they came back)</label>
          <div class="f"><label for="unote">Add a note (optional)</label><input id="unote" name="note" maxlength="300" placeholder="e.g. Sent with TCS, tracking 1234"></div>
          <button class="btn pink" type="submit">Save changes</button></form>
          <p class="hint muted" style="font-size:13px;margin:10px 0 0">The customer sees status updates and notes on their order page${o.email ? ' and gets an email' : ''}.</p></div>
        <div class="card"><h2 style="margin-bottom:10px">History</h2><ul class="events">${d.events.map((e) => `<li>${esc(e.message)}<time>${dt(e.created_at)}</time></li>`).join('')}</ul></div>
        ${d.history && d.history.length ? `<div class="card"><details><summary><b>Status changes (${d.history.length})</b></summary><ul class="events" style="margin-top:10px">${d.history.map((h) => `<li>${h.field === 'status' ? 'Order' : 'Payment'}: ${esc((h.field === 'status' ? STATUS : PAY)[h.from_value] || h.from_value || '–')} → <b>${esc((h.field === 'status' ? STATUS : PAY)[h.to_value] || h.to_value)}</b> · ${esc(h.admin || h.changed_by)}${h.note ? ` · ${esc(h.note)}` : ''}<time>${dt(h.created_at)}</time></li>`).join('')}</ul></details></div>` : ''}
        ${d.payments && d.payments.length ? `<div class="card"><h2 style="margin-bottom:10px">Payments</h2><ul class="events">${d.payments.map((pm) => `<li>${esc(METHOD[pm.provider] || pm.provider)} · ${rs(pm.amount)} · <b>${esc(pm.status.replace('_', ' '))}</b>${pm.verified ? ' ✔ verified' : ''}${pm.transaction_id ? ` · ${esc(pm.transaction_id)}` : ''}<time>${dt(pm.updated_at)}</time></li>`).join('')}</ul></div>` : ''}
        ${d.logs.length ? `<div class="card"><details><summary><b>PayFast log (${d.logs.length})</b></summary><ul class="events" style="margin-top:10px">${d.logs.map((l) => `<li>${esc(l.kind)} · ${l.valid ? 'valid' : '<b style="color:var(--red)">not verified</b>'} · ${esc(l.payload.err_code || '')} ${esc(l.payload.err_msg || l.payload.message || '')}<time>${dt(l.created_at)}</time></li>`).join('')}</ul></details></div>` : ''}
      </div></div>`;
    $('#printBtn').addEventListener('click', () => window.print());
    $('#upy').addEventListener('change', (e) => { $('#restockBox').hidden = !(e.target.value === 'refunded' && o.status !== 'cancelled'); });
    $('#uf').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target; const b = f.querySelector('button[type=submit]');
      if (f.status.value === 'cancelled' && o.status !== 'cancelled' && !await ask('Cancel this order? Stock will be returned.')) return;
      b.disabled = true;
      try { await api('/orders/' + id, { method: 'PUT', body: { status: f.status.value, payment_status: f.payment_status.value, note: f.note.value, restock: f.restock.checked } }); toast('Order updated'); route(); } catch (err) { fail(err); b.disabled = false; }
    });
  }

  Object.assign(K.views, { orders, orderDetail });
})(window.ZKA);
