/* Zeekaboo admin panel – My account: admin name, login email and password. */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, pager, loadCats, qsHash } = K;
  const route = () => K.route();

  // ---------- account ----------
  function account() {
    main().innerHTML = top('My account') + `<form class="card" id="pf" style="max-width:480px"><h2 style="margin-bottom:10px">My details</h2><div id="perr"></div>
      <div class="f"><label for="p1">Name</label><input id="p1" maxlength="80" required value="${esc(K.me.name)}"></div>
      <div class="f"><label for="p2">Login email</label><input id="p2" type="email" maxlength="160" required value="${esc(K.me.email)}"></div>
      <p class="muted" style="margin:0 0 10px;font-size:13px">Role: <b>${K.me.role === 'owner' ? 'Owner (full access)' : 'Staff'}</b></p>
      <button class="btn pink" type="submit">Save details</button></form>
      <form class="card" id="af" style="max-width:480px"><h2 style="margin-bottom:10px">Change password</h2><div id="aerr"></div>
      <div class="f"><label for="a1">Current password</label><input id="a1" type="password" autocomplete="current-password" required></div>
      <div class="f"><label for="a2">New password</label><input id="a2" type="password" autocomplete="new-password" minlength="10" required><span class="hint">At least 10 characters.</span></div>
      <button class="btn pink" type="submit">Change password</button></form>`;
    $('#pf').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { const r = await api('/profile', { method: 'PUT', body: { name: $('#p1').value, email: $('#p2').value } }); K.me = { ...K.me, ...r.admin }; toast('Details saved'); } catch (err) { $('#perr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    });
    $('#af').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api('/password', { method: 'POST', body: { current: $('#a1').value, next: $('#a2').value } }); toast('Password changed'); e.target.reset(); } catch (err) { $('#aerr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    });
  }

  Object.assign(K.views, { account });
})(window.ZKA);
