/* Zeekaboo admin panel – Dashboard: sales numbers, sales chart, latest orders, orders by status, low stock. */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, pager, loadCats, qsHash } = K;
  const route = () => K.route();

  // ---------- dashboard ----------
  async function dashboard() {
    const d = await api('/dashboard');
    const newN = d.byStatus.pending || 0; const nc = $('#newCount'); if (nc) { nc.textContent = newN; nc.hidden = !newN; }
    const max = Math.max(1, ...d.days.map((x) => x.total));
    main().innerHTML = top('Dashboard', '<a class="btn pink" href="#/products/new">+ Add product</a>') + `
      ${d.awaitingPayment ? `<a class="msg warn" style="display:block;text-decoration:none" href="#/orders?payment_status=awaiting_verification">💰 ${d.awaitingPayment} bank/wallet payment${d.awaitingPayment > 1 ? 's' : ''} waiting for you to check →</a>` : ''}
      ${newN ? `<a class="msg ok" style="display:block;text-decoration:none" href="#/orders?status=pending">🛍️ ${newN} new order${newN > 1 ? 's' : ''} to confirm →</a>` : ''}
      <div class="stats"><div class="stat"><span>Total sales</span><b>${rs(d.totals.sales)}</b><span>${rs(d.totals.paid)} paid</span></div>
        <div class="stat"><span>Total orders</span><b>${d.totals.orders}</b><span><a href="#/orders?status=pending">${d.totals.pending} pending</a> · <a href="#/orders?status=delivered">${d.totals.completed} completed</a></span></div>
        <div class="stat"><span>Customers</span><b>${d.totals.customers}</b><span><a href="#/customers">registered accounts</a></span></div>
        <div class="stat"><span>Products</span><b>${d.totals.products}</b><span>${d.totals.activeProducts} shown in store</span></div></div>
      <div class="stats"><div class="stat hl"><span>Today</span><b>${rs(d.today.t)}</b><span>${d.today.n} orders</span></div>
        <div class="stat"><span>Last 7 days</span><b>${rs(d.week.t)}</b><span>${d.week.n} orders</span></div>
        <div class="stat"><span>Last 30 days</span><b>${rs(d.month.t)}</b><span>${d.month.n} orders</span></div>
        <div class="stat"><span>Average order (30 days)</span><b>${rs(d.month.n ? d.month.t / d.month.n : 0)}</b><span>excl. cancelled</span></div></div>
      <div class="grid2"><div>
        <div class="card"><h2>Sales, last 14 days</h2><div class="bars">${d.days.map((x) => `<div title="${esc(x.day)}: ${rs(x.total)} (${x.orders} orders)"><i style="height:${(x.total / max) * 100}%"></i><small>${x.day.slice(8)}</small></div>`).join('')}</div></div>
        <div class="card"><div class="top" style="margin:0 0 8px"><h2>Latest orders</h2><a class="btn ghost sm" href="#/orders">All orders</a></div>
          ${d.recent.length ? `<div class="tbl"><table><tbody>${d.recent.map((o) => `<tr class="click" data-href="#/orders/${o.id}"><td><b>${esc(o.number)}</b><br><span class="muted">${esc(o.customer_name)} · ${esc(o.city)}</span></td><td>${rs(o.total)}</td><td>${pill(o.status, STATUS)}</td><td>${pill(o.payment_status, PAY)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No orders yet. They will show up here.</p>'}</div>
      </div><div>
        <div class="card"><h2>Orders by status</h2><dl class="kv" style="margin-top:10px">${Object.keys(STATUS).map((s) => `<dt>${pill(s, STATUS)}</dt><dd><a href="#/orders?status=${s}">${d.byStatus[s] || 0}</a></dd>`).join('')}</dl></div>
        <div class="card"><div class="top" style="margin:0 0 8px"><h2>Low stock</h2><a class="btn ghost sm" href="#/inventory?stock=low">Inventory</a></div>${d.lowStock.length ? `<table><tbody>${d.lowStock.map((p) => `<tr class="click" data-href="#/products/${p.id}"><td>${esc(p.name)}</td><td><b style="color:${p.stock ? '#B07A00' : 'var(--red)'}">${p.stock ? p.stock + ' left' : 'Sold out'}</b></td></tr>`).join('')}</tbody></table>` : '<p class="muted">All products have enough stock.</p>'}</div>
      </div></div>`;
  }

  Object.assign(K.views, { dashboard });
})(window.ZKA);
