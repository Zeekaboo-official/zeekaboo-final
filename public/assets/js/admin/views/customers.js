/* Zeekaboo admin panel – Customers: registered accounts, their contact details, addresses and orders; block / unblock. */
(function (K) {
  'use strict';
  const { $, esc, rs, dt, STATUS, PAY, H, ask, api, toast, fail, pill, main, top, pager, qsHash } = K;
  const CST = { active: 'Active', blocked: 'Blocked' };

  const tabs = (on) => `<div class="tabs" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px"><a class="btn ${on === 'accounts' ? '' : 'ghost'}" href="#/customers">Accounts</a><a class="btn ${on === 'messages' ? '' : 'ghost'}" href="#/customers?view=messages">Messages</a><a class="btn ${on === 'subscribers' ? '' : 'ghost'}" href="#/customers?view=subscribers">Newsletter subscribers</a></div>`;

  // Messages from the Contact page form
  async function messages(q) {
    const page = +(q.get('page') || 1);
    const d = await api('/messages?' + q.toString());
    const st = q.get('status') || '';
    main().innerHTML = top('Customers') + tabs('messages') + `<div class="card">
      ${d.ready ? '' : '<div class="msg warn" style="margin-bottom:10px">The messages table is not in the database yet. Run database/migrations/004_contact_messages.sql once in the Neon SQL Editor (see docs/UPDATE_DEC15_REPORT.md).</div>'}
      <form class="filters" id="mf"><input type="hidden" name="view" value="messages"><input name="q" placeholder="Name, email or subject" value="${esc(q.get('q'))}">
        <select name="status"><option value="">All messages</option><option value="new"${st === 'new' ? ' selected' : ''}>Not answered</option><option value="done"${st === 'done' ? ' selected' : ''}>Answered</option></select><button class="btn" type="submit">Search</button></form>
      <p class="muted" style="margin:4px 0 10px">${d.unread} not answered · ${d.total} shown. Reply by email, phone or WhatsApp, then mark the message as answered.</p>
      ${d.items.length ? d.items.map((m) => `<article class="card" style="margin:0 0 10px;border:1px solid var(--line)${m.status === 'new' ? ';border-left:5px solid var(--pink)' : ''}">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px"><div><b>${esc(m.subject)}</b> <span class="pill">${m.status === 'new' ? 'Not answered' : 'Answered'}</span><div class="muted">${esc(m.name)} · <a href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: ' + m.subject)}">${esc(m.email)}</a>${m.phone ? ` · <a href="tel:${esc(m.phone.replace(/\s/g, ''))}">${esc(m.phone)}</a>` : ''} · ${dt(m.created_at)}</div></div>
        <div style="display:flex;gap:6px;align-items:flex-start"><button class="btn ghost sm" type="button" data-mstat="${m.id}" data-to="${m.status === 'new' ? 'done' : 'new'}">${m.status === 'new' ? 'Mark answered' : 'Mark not answered'}</button><button class="btn danger sm" type="button" data-mdel="${m.id}">Delete</button></div></div>
        <p style="white-space:pre-wrap;margin:10px 0 0">${esc(m.message)}</p></article>`).join('') : '<p class="muted">No messages yet.</p>'}
      ${pager(d, page, 'customers', q)}</div>`;
    $('#mf').addEventListener('submit', (e) => { e.preventDefault(); const p = new URLSearchParams(); new FormData(e.target).forEach((v, k) => { if (v) p.set(k, v); }); H.set('#/customers?' + p); });
    main().onclick = async (e) => {
      const s = e.target.closest('[data-mstat]'); const del = e.target.closest('[data-mdel]');
      try {
        if (s) { await api('/messages/' + s.dataset.mstat, { method: 'PATCH', body: { status: s.dataset.to } }); toast('Saved'); K.route(); }
        if (del) { if (!await ask('Delete this message?', 'Delete')) return; await api('/messages/' + del.dataset.mdel, { method: 'DELETE' }); toast('Deleted'); K.route(); }
      } catch (err) { fail(err); }
    };
  }

  // Emails from the footer "Stay in the Loop!" form
  async function subscribers(q) {
    const page = +(q.get('page') || 1);
    const d = await api('/subscribers?' + q.toString());
    main().innerHTML = top('Customers', `<a class="btn ghost" href="/api/admin/subscribers.csv" download>Download CSV</a>`) + tabs('subscribers') + `<div class="card">
      ${d.ready ? '' : '<div class="msg warn" style="margin-bottom:10px">The newsletter table is not in the database yet. Run database/migrations/003_newsletter.sql once in the Neon SQL Editor (see docs/UPDATE_DEC15_REPORT.md, section 3).</div>'}
      <form class="filters" id="nf"><input type="hidden" name="view" value="subscribers"><input name="q" placeholder="Email" value="${esc(q.get('q'))}"><button class="btn" type="submit">Search</button>${q.get('q') ? '<a class="btn ghost" href="#/customers?view=subscribers">Clear</a>' : ''}</form>
      <p class="muted" style="margin:4px 0 10px">${d.total} ${d.total === 1 ? 'subscriber' : 'subscribers'}. To send them news, download the CSV and import it into your email tool, or email them yourself.</p>
      ${d.items.length ? `<div class="tbl"><table><thead><tr><th>Email</th><th>Form</th><th>Subscribed</th><th></th></tr></thead><tbody>
        ${d.items.map((x) => `<tr><td><a href="mailto:${esc(x.email)}">${esc(x.email)}</a></td><td class="muted">${esc(x.source)}</td><td class="muted">${dt(x.created_at)}</td><td style="text-align:right"><button class="btn danger sm" type="button" data-unsub="${x.id}" data-email="${esc(x.email)}">Remove</button></td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted">No subscribers yet.</p>'}
      ${pager(d, page, 'customers', q)}</div>`;
    $('#nf').addEventListener('submit', (e) => { e.preventDefault(); const p = new URLSearchParams(); new FormData(e.target).forEach((v, k) => { if (v) p.set(k, v); }); H.set('#/customers?' + p); });
    main().onclick = async (e) => {
      const b = e.target.closest('[data-unsub]'); if (!b) return;
      if (!await ask(`Remove ${b.dataset.email} from the newsletter list?`, 'Remove')) return;
      try { await api('/subscribers/' + b.dataset.unsub, { method: 'DELETE' }); toast('Removed'); K.route(); } catch (err) { fail(err); }
    };
  }

  async function customers() {
    const q = qsHash(); const page = +(q.get('page') || 1);
    if (q.get('view') === 'subscribers') return subscribers(q);
    if (q.get('view') === 'messages') return messages(q);
    const d = await api('/customers?' + q.toString());
    main().innerHTML = top('Customers') + tabs('accounts') + `<div class="card">
      <form class="filters" id="cf"><input name="q" placeholder="Name, email or phone" value="${esc(q.get('q'))}">
        <select name="status"><option value="">All accounts</option><option value="active"${q.get('status') === 'active' ? ' selected' : ''}>Active</option><option value="blocked"${q.get('status') === 'blocked' ? ' selected' : ''}>Blocked</option></select>
        <button class="btn" type="submit">Filter</button>${[...q].length ? '<a class="btn ghost" href="#/customers">Clear</a>' : ''}</form>
      ${d.items.length ? `<div class="tbl"><table><thead><tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Account</th><th>Joined</th></tr></thead><tbody>
        ${d.items.map((c) => `<tr class="click" data-href="#/customers/${c.id}"><td><b>${esc(c.name)}</b><br><span class="muted">${esc(c.email)}</span></td><td>${esc(c.phone || '–')}</td><td>${c.orders}</td><td>${rs(c.spent)}</td><td>${pill(c.status, CST)}</td><td class="muted">${dt(c.created_at)}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted">No registered customers yet. Customers who check out as guests are not listed here – you will find them in Orders.</p>'}
      ${pager(d, page, 'customers', q)}</div>`;
    $('#cf').addEventListener('submit', (e) => { e.preventDefault(); const p = new URLSearchParams(); new FormData(e.target).forEach((v, k) => { if (v) p.set(k, v); }); H.set('#/customers' + (p.toString() ? '?' + p : '')); });
  }

  async function customerDetail(id) {
    const d = await api('/customers/' + id); const c = d.customer;
    const wa = c.phone ? c.phone.replace(/^0/, '92') : '';
    main().innerHTML = top(esc(c.name), `<a class="btn ghost" href="#/customers">← Customers</a>${wa ? `<a class="btn teal" target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}">WhatsApp</a>` : ''}`) + `
      <div class="grid2"><div>
        <div class="card"><h2 style="margin-bottom:10px">Orders (${d.orders.length})</h2>
        ${d.orders.length ? `<div class="tbl"><table><thead><tr><th>Order</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Date</th></tr></thead><tbody>
          ${d.orders.map((o) => `<tr class="click" data-href="#/orders/${o.id}"><td><b>${esc(o.number)}</b></td><td>${o.items || 0}</td><td>${rs(o.total)}</td><td>${pill(o.payment_status, PAY)}</td><td>${pill(o.status, STATUS)}</td><td class="muted">${dt(o.created_at)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No orders yet.</p>'}</div>
      </div><div>
        <div class="card"><h2 style="margin-bottom:10px">Contact details</h2><dl class="kv"><dt>Email</dt><dd><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></dd>
          <dt>Mobile</dt><dd>${c.phone ? `<a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>` : '–'}</dd><dt>Joined</dt><dd>${dt(c.created_at)}</dd>
          <dt>Last login</dt><dd>${c.last_login_at ? dt(c.last_login_at) : '–'}</dd><dt>Total spent</dt><dd><b>${rs(d.spent)}</b></dd><dt>Account</dt><dd>${pill(c.status, CST)}</dd></dl>
          <button class="btn ${c.status === 'active' ? 'danger' : 'pink'} sm" type="button" id="toggle" style="margin-top:12px">${c.status === 'active' ? 'Block this account' : 'Unblock this account'}</button>
          <p class="hint muted" style="font-size:13px;margin:8px 0 0">Blocked customers cannot log in. Their past orders are kept.</p></div>
        <div class="card"><h2 style="margin-bottom:10px">Saved addresses</h2>${d.addresses.length ? `<ul class="events">${d.addresses.map((a) => `<li><b>${esc(a.label)}</b>${a.is_default ? ' (default)' : ''}<br>${esc(a.name)} · ${esc(a.phone)}<br>${esc(a.address)}, ${esc(a.city)}</li>`).join('')}</ul>` : '<p class="muted">No saved addresses.</p>'}</div>
      </div></div>`;
    $('#toggle').addEventListener('click', async () => {
      const next = c.status === 'active' ? 'blocked' : 'active';
      if (next === 'blocked' && !await ask(`Block ${c.name}? They will not be able to log in.`, 'Block')) return;
      try { await api('/customers/' + id, { method: 'PATCH', body: { status: next } }); toast(next === 'blocked' ? 'Account blocked' : 'Account unblocked'); K.route(); } catch (err) { fail(err); }
    });
  }

  Object.assign(K.views, { customers, customerDetail });
})(window.ZKA);
