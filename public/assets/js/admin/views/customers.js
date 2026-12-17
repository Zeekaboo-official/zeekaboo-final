/* Zeekaboo admin panel – Customers: registered accounts, their contact details, addresses and orders; block / unblock. */
(function (K) {
  'use strict';
  const { $, esc, rs, dt, STATUS, PAY, H, ask, api, toast, fail, pill, main, top, pager, qsHash } = K;
  const CST = { active: 'Active', blocked: 'Blocked' };

  const tabs = (on) => `<div class="tabs" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px"><a class="btn ${on === 'accounts' ? '' : 'ghost'}" href="#/customers">Accounts</a><a class="btn ${on === 'messages' ? '' : 'ghost'}" href="#/customers?view=messages">Messages</a><a class="btn ${on === 'reviews' ? '' : 'ghost'}" href="#/customers?view=reviews">Reviews</a><a class="btn ${on === 'subscribers' ? '' : 'ghost'}" href="#/customers?view=subscribers">Newsletter subscribers</a></div>`;

  // Customer reviews for the home page ("What our customers say")
  async function reviewsView() {
    const d = await api('/reviews');
    const form = (r = {}) => `<form class="card rvf" data-id="${r.id || ''}" style="margin:0 0 12px;border:1px solid ${r.id && r.published === false ? 'var(--pink-deep,#D62D60)' : 'var(--line)'}">
      ${r.id && r.published === false ? `<div class="msg warn" style="margin-bottom:10px">${r.source === 'Website feedback form' ? 'Sent by a customer through the website. ' : ''}Not shown on the website yet – check it, then tick "Show on the website" and save.</div>` : ''}
      <div class="row"><div class="f"><label>Customer name *</label><input name="name" maxlength="80" required value="${esc(r.name || '')}" placeholder="e.g. Sana A."></div>
        <div class="f"><label>City (optional)</label><input name="place" maxlength="80" value="${esc(r.place || '')}" placeholder="Karachi"></div>
        <div class="f" style="max-width:150px"><label>Stars (optional)</label><select name="rating"><option value="">No rating</option>${[5, 4, 3, 2, 1].map((n) => `<option value="${n}"${r.rating === n ? ' selected' : ''}>${n} star${n > 1 ? 's' : ''}</option>`).join('')}</select></div></div>
      ${d.details === false ? '' : `<div class="row"><div class="f"><label>Title (optional)</label><input name="title" maxlength="100" value="${esc(r.title || '')}" placeholder="e.g. My son loves it"></div>
        <div class="f" style="max-width:170px"><label>Date written</label><input name="review_date" type="date" value="${esc(r.review_day || '')}"></div></div>
      <div class="row"><div class="f"><label>Product (SKU or web name, optional)</label><input name="product" maxlength="120" value="${esc(r.product_sku || r.product_slug || '')}" placeholder="ZK-101">${r.product_name ? `<span class="hint">${esc(r.product_name)}</span>` : ''}</div>
        <div class="f"><label>Order number (optional)</label><input name="order_number" maxlength="40" value="${esc(r.order_number || '')}" placeholder="ZK-…"><span class="hint">${r.id ? (r.verified ? '✓ Order found – shown as "Verified purchase"' : 'No matching order – not marked as verified') : 'Shown as "Verified purchase" only if this order exists in your shop'}</span></div></div>`}
      <div class="f"><label>Review *</label><textarea name="text" maxlength="600" rows="3" required>${esc(r.text || '')}</textarea></div>
      <div class="row"><div class="f"><label>Where it came from (only you see this)</label><input name="source" maxlength="80" value="${esc(r.source || '')}" placeholder="WhatsApp message, Google review…"></div>
        <div class="f" style="max-width:110px"><label>Order</label><input name="position" type="number" value="${r.position || 0}"></div></div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><label class="checks"><input type="checkbox" name="published"${r.published === false ? '' : ' checked'}> Show on the website</label>
        <button class="btn" type="submit">${r.id ? 'Save' : 'Add review'}</button>${r.id ? `<button class="btn danger" type="button" data-rdel="${r.id}">Delete</button>` : ''}</div></form>`;
    main().innerHTML = top('Customers') + tabs('reviews') + `<div class="card">
      ${d.ready ? '' : '<div class="msg warn" style="margin-bottom:10px">The reviews table is not in the database yet. Run database/migrations/005_reviews.sql once in the Neon SQL Editor (see docs/archive/UPDATE_DEC15_PART3_REPORT.md).</div>'}
      ${d.ready && d.details === false ? '<div class="msg warn" style="margin-bottom:10px">To add a title, product, date and "Verified purchase" to reviews, run database/migrations/007_review_details.sql once in the Neon SQL Editor (see docs/archive/UPDATE_DEC15_PART4_REPORT.md).</div>' : ''}
      <div class="msg warn" style="margin-bottom:12px">Only add reviews that customers really sent you, with their permission to show their name. The home page section stays hidden until at least one review is shown.</div>
      <h2 style="margin:0 0 8px">Add a review</h2>${form()}
      <h2 style="margin:18px 0 8px">Reviews (${d.items.length})</h2>${d.items.map(form).join('') || '<p class="muted">No reviews yet.</p>'}</div>`;
    main().onsubmit = async (e) => {
      const f = e.target.closest('.rvf'); if (!f) return; e.preventDefault();
      const body = { name: f.name.value, place: f.place.value, rating: f.rating.value, text: f.text.value, source: f.source.value, position: f.position.value, published: f.published.checked };
      if (f.title) Object.assign(body, { title: f.title.value, review_date: f.review_date.value, product: f.product.value, order_number: f.order_number.value });
      try { if (f.dataset.id) await api('/reviews/' + f.dataset.id, { method: 'PUT', body }); else await api('/reviews', { method: 'POST', body }); toast('Saved'); K.route(); } catch (err) { fail(err); }
    };
    main().onclick = async (e) => {
      const b = e.target.closest('[data-rdel]'); if (!b) return;
      if (!await ask('Delete this review?', 'Delete')) return;
      try { await api('/reviews/' + b.dataset.rdel, { method: 'DELETE' }); toast('Deleted'); K.route(); } catch (err) { fail(err); }
    };
  }

  // Messages from the Contact page form
  async function messages(q) {
    const page = +(q.get('page') || 1);
    const d = await api('/messages?' + q.toString());
    const st = q.get('status') || '';
    main().innerHTML = top('Customers') + tabs('messages') + `<div class="card">
      ${d.ready ? '' : '<div class="msg warn" style="margin-bottom:10px">The messages table is not in the database yet. Run database/migrations/004_contact_messages.sql once in the Neon SQL Editor (see docs/archive/UPDATE_DEC15_REPORT.md).</div>'}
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
      ${d.ready ? '' : '<div class="msg warn" style="margin-bottom:10px">The newsletter table is not in the database yet. Run database/migrations/003_newsletter.sql once in the Neon SQL Editor (see docs/archive/UPDATE_DEC15_REPORT.md, section 3).</div>'}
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
    if (q.get('view') === 'reviews') return reviewsView();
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
