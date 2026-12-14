/* Zeekaboo admin panel – Admin users (owner only): add staff or owners, switch accounts off, reset passwords.
   Owner = full access. Staff = everything except Settings and Admin users. */
(function (K) {
  'use strict';
  const { $, $$, esc, dt, api, toast, fail, pill, main, top, ask } = K;
  const ROLE = { owner: 'Owner', staff: 'Staff' };

  async function users() {
    const d = await api('/users');
    main().innerHTML = top('Admin users') + `<div class="grid2"><div class="card"><div class="tbl"><table><thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Last login</th><th></th></tr></thead><tbody>
      ${d.items.map((a) => `<tr data-id="${a.id}"><td><b>${esc(a.name)}</b><br><span class="muted">${esc(a.email)}</span></td><td>${pill(a.role, ROLE)}</td><td>${a.active ? 'Active' : '<b style="color:var(--red)">Switched off</b>'}</td><td class="muted">${a.last_login_at ? dt(a.last_login_at) : '–'}</td>
        <td style="white-space:nowrap">${a.id === K.me.id ? '<span class="muted">You</span>' : `<button class="btn ghost sm" type="button" data-role="${a.role === 'owner' ? 'staff' : 'owner'}">Make ${a.role === 'owner' ? 'staff' : 'owner'}</button> <button class="btn ${a.active ? 'danger' : 'pink'} sm" type="button" data-active="${a.active ? 0 : 1}">${a.active ? 'Switch off' : 'Switch on'}</button> <button class="btn ghost sm" type="button" data-pw>New password</button>`}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint muted" style="font-size:13px">Owner: full access. Staff: orders, products, inventory, categories, customers, discount codes and pages – not Settings or Admin users.</p></div>
      <form class="card" id="uf"><h2 style="margin-bottom:10px">Add an admin</h2><div id="uerr"></div>
        <div class="f"><label for="u1">Name</label><input id="u1" name="name" maxlength="80" required></div>
        <div class="f"><label for="u2">Login email</label><input id="u2" name="email" type="email" maxlength="160" required></div>
        <div class="f"><label for="u3">Password</label><input id="u3" name="password" type="password" minlength="10" autocomplete="new-password" required><span class="hint">At least 10 characters. Share it privately; they can change it in My account.</span></div>
        <div class="f"><label for="u4">Role</label><select id="u4" name="role"><option value="staff">Staff</option><option value="owner">Owner</option></select></div>
        <button class="btn pink" type="submit">Add admin</button></form></div>`;
    $('#uf').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      try { await api('/users', { method: 'POST', body: { name: f.name.value, email: f.email.value, password: f.password.value, role: f.role.value } }); toast('Admin added'); K.route(); } catch (err) { $('#uerr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    });
    $$('tr[data-id] button').forEach((b) => b.addEventListener('click', async () => {
      const id = b.closest('tr').dataset.id; const body = {};
      if (b.dataset.role) body.role = b.dataset.role;
      if (b.dataset.active !== undefined) { body.active = b.dataset.active === '1'; if (!body.active && !await ask('Switch this admin off? They will not be able to log in.', 'Switch off')) return; }
      if (b.hasAttribute('data-pw')) return newPassword(id);
      try { await api('/users/' + id, { method: 'PATCH', body }); toast('Saved'); K.route(); } catch (err) { fail(err); }
    }));
  }

  // In-page box to set a new password for another admin
  function newPassword(id) {
    const d = document.createElement('div'); d.className = 'ask';
    d.innerHTML = `<form class="askbox" role="dialog" aria-modal="true"><p>New password for this admin (at least 10 characters):</p>
      <input type="password" minlength="10" required autocomplete="new-password" style="height:44px;border-radius:12px;border:2px solid var(--line);padding:0 12px;font:inherit">
      <div><button class="btn ghost" type="button" data-n>Cancel</button><button class="btn pink" type="submit">Save</button></div></form>`;
    document.body.appendChild(d); const inp = d.querySelector('input'); inp.focus();
    d.addEventListener('click', (e) => { if (e.target.closest('[data-n]') || e.target === d) d.remove(); });
    d.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (inp.value.length < 10) return toast('At least 10 characters', true);
      try { await api('/users/' + id, { method: 'PATCH', body: { password: inp.value } }); d.remove(); toast('Password changed'); } catch (err) { fail(err); }
    });
  }

  Object.assign(K.views, { users });
})(window.ZKA);
