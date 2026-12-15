/* Zeekaboo store – customer account pages:
   log in, create account, forgot password, reset password, and "My account"
   (orders, saved addresses, profile and password). Uses the same panels, fields and buttons as checkout. */
(function (Z) {
  'use strict';
  const { $, $$, esc, rs, api } = Z;

  const STATUS = { pending: 'Placed', confirmed: 'Confirmed', packed: 'Packed', shipped: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled' };
  const PAY = { unpaid: 'Not paid yet', awaiting_verification: 'Checking payment', paid: 'Paid', failed: 'Payment failed', refunded: 'Refunded' };
  const date = (d) => new Date(d).toLocaleDateString('en-PK', { dateStyle: 'medium' });
  // Only go back to pages on this website after logging in
  const nextUrl = (params) => { const n = params.get('next') || ''; return /^\/[a-z]/i.test(n) && !n.startsWith('//') ? n : '/account'; };

  const box = (title, intro, inner) => `<div class="wrap" style="padding-block:clamp(28px,4vw,56px)"><div class="panel narrow" style="padding:clamp(20px,3vw,32px);margin:0 auto">
    <h1 style="font-size:36px;margin-bottom:8px">${title}</h1>${intro ? `<p style="color:var(--soft);margin:0 0 18px">${intro}</p>` : ''}${inner}</div></div>`;
  const field = (id, label, attrs = '', value = '', hint = '') => `<div class="f"><label for="${id}">${label}</label><input id="${id}" ${attrs} value="${esc(value)}">${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
  const msg = (el, text, ok) => { el.innerHTML = `<div class="msg ${ok ? 'ok' : 'err'}">${esc(text)}</div>`; };

  async function busy(btn, label, fn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = label;
    try { return await fn(); } finally { btn.disabled = false; btn.textContent = old; }
  }

  // ---------- email code step (OTP) – used by "Create an account" and "Log in with a code" ----------
  // Shows "We sent a 6-digit code to …", the code box, Verify, and "Send a new code" (available after 60 seconds).
  function codeStep(target, { email, verify, resend, back }) {
    target.innerHTML = `<form id="otpForm" novalidate>
      <p class="otp-sent">We sent a 6-digit code to <b>${esc(email)}</b>. It works for 10 minutes. Check your spam folder if you can't see it.</p>
      <div class="f"><label for="otpCode">6-digit code</label><input id="otpCode" class="otp-in" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" required></div>
      <button class="btn pink" type="submit">Verify</button>
      <div id="otpMsg" style="margin-top:12px" role="status" aria-live="polite"></div>
      <p class="otp-more"><button type="button" class="linkbtn" id="otpResend" disabled>Send a new code</button><span id="otpWait"></span>${back ? '<button type="button" class="linkbtn" id="otpBack">Use a different email</button>' : ''}</p></form>`;
    const code = $('#otpCode'); code.focus();
    code.addEventListener('input', () => { code.value = code.value.replace(/\D/g, '').slice(0, 6); });
    let timer = 0;
    const wait = (sec) => {
      clearInterval(timer); const b = $('#otpResend'); let left = sec; b.disabled = true;
      const tick = () => { if (!document.body.contains(b)) return clearInterval(timer); if (left <= 0) { clearInterval(timer); b.disabled = false; $('#otpWait').textContent = ''; return; } $('#otpWait').textContent = ` (in ${left} s)`; left -= 1; };
      tick(); timer = setInterval(tick, 1000);
    };
    wait(60);
    $('#otpForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!/^\d{6}$/.test(code.value)) return msg($('#otpMsg'), 'Please enter the 6-digit code from the email.');
      await busy(e.target.querySelector('button[type=submit]'), 'Checking…', async () => {
        try { await verify(code.value); } catch (err) { msg($('#otpMsg'), err.message); code.select(); }
      });
    });
    $('#otpResend').addEventListener('click', async () => {
      try { const r = await resend(); msg($('#otpMsg'), 'A new code is on its way. Only the newest code works.', true); code.value = ''; code.focus(); wait((r && r.resendIn) || 60); } catch (err) { msg($('#otpMsg'), err.message); }
    });
    if (back) $('#otpBack').addEventListener('click', back);
  }

  // ---------- log in ----------
  async function login(params) {
    Z.setTitle('Log in');
    const me = await api('/account/me');
    if (me.customer) return Z.go(nextUrl(params), { replace: true });
    Z.app.innerHTML = box('Log in', 'Log in to check out faster, use your saved addresses and see your orders.',
      `<form id="lf" novalidate>${field('lEmail', 'Email', 'type="email" autocomplete="email" required maxlength="160"')}
      ${field('lPass', 'Password', 'type="password" autocomplete="current-password" required')}
      <button class="btn pink" type="submit">Log in</button><div id="lMsg" style="margin-top:12px"></div></form>
      ${Z.BOOT.otp ? '<p style="margin:14px 0 0"><button type="button" class="linkbtn" id="codeLogin">Log in with an email code instead</button></p>' : ''}
      <p style="margin:18px 0 0;display:flex;gap:14px;flex-wrap:wrap"><a href="/forgot-password">Forgot your password?</a><a href="/register${params.get('next') ? '?next=' + encodeURIComponent(params.get('next')) : ''}">Create an account</a></p>
      <p style="color:var(--soft);font-size:14px;margin:12px 0 0">No account? You can still <a href="/checkout">check out as a guest</a>.</p>`);
    $('#lf').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $('#lEmail').value.trim(); const password = $('#lPass').value;
      if (!email || !password) return msg($('#lMsg'), 'Please enter your email and password.');
      await busy(e.target.querySelector('button'), 'Logging in…', async () => {
        try { await api('/account/login', { method: 'POST', body: { email, password } }); Z.go(nextUrl(params), { replace: true }); } catch (err) { msg($('#lMsg'), err.message); }
      });
    });
    // Log in with a code sent to the email (no password needed)
    if ($('#codeLogin')) $('#codeLogin').addEventListener('click', () => {
      const form = $('#lf'); const email0 = $('#lEmail').value.trim();
      $('#codeLogin').parentElement.remove();
      form.outerHTML = `<form id="cf" novalidate>${field('cEmail', 'Email', 'type="email" autocomplete="email" required maxlength="160"', email0)}
        <button class="btn pink" type="submit">Send me a code</button><div id="cMsg" style="margin-top:12px"></div></form>`;
      const ask = async (email) => api('/account/login/code', { method: 'POST', body: { email } });
      $('#cf').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = $('#cEmail').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return msg($('#cMsg'), 'Please enter a valid email address.');
        await busy(e.target.querySelector('button'), 'Sending…', async () => {
          try {
            await ask(email);
            const holder = document.createElement('div'); $('#cf').replaceWith(holder);
            codeStep(holder, {
              email,
              verify: async (code) => { await api('/account/login/code/verify', { method: 'POST', body: { email, code } }); Z.go(nextUrl(params), { replace: true }); },
              resend: () => ask(email),
              back: () => Z.go('/login' + (params.get('next') ? '?next=' + encodeURIComponent(params.get('next')) : ''), { replace: true }),
            });
          } catch (err) { msg($('#cMsg'), err.message); }
        });
      });
      $('#cEmail').focus();
    });
  }

  // ---------- create account ----------
  async function register(params) {
    Z.setTitle('Create an account');
    const me = await api('/account/me');
    if (me.customer) return Z.go(nextUrl(params), { replace: true });
    Z.app.innerHTML = box('Create an account', 'Save your addresses, check out faster and follow all your orders.',
      `<form id="rf" novalidate>${field('rName', 'Full name', 'autocomplete="name" required maxlength="80"')}
      ${field('rEmail', 'Email', 'type="email" autocomplete="email" required maxlength="160"')}
      ${field('rPhone', 'Mobile number (optional)', 'type="tel" inputmode="tel" placeholder="03xx xxxxxxx" autocomplete="tel"')}
      ${field('rPass', 'Password', 'type="password" autocomplete="new-password" required minlength="8"', '', 'At least 8 characters.')}
      <button class="btn pink" type="submit">Create account</button><div id="rMsg" style="margin-top:12px"></div></form>
      <p style="margin:18px 0 0">Already have an account? <a href="/login${params.get('next') ? '?next=' + encodeURIComponent(params.get('next')) : ''}">Log in</a></p>`);
    $('#rf').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = { name: $('#rName').value.trim(), email: $('#rEmail').value.trim(), phone: $('#rPhone').value.trim(), password: $('#rPass').value };
      if (body.name.length < 2) return msg($('#rMsg'), 'Please enter your name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return msg($('#rMsg'), 'Please enter a valid email address.');
      if (body.password.length < 8) return msg($('#rMsg'), 'Password must be at least 8 characters.');
      if (!Z.BOOT.otp) {
        await busy(e.target.querySelector('button'), 'Creating your account…', async () => {
          try { await api('/account/register', { method: 'POST', body }); Z.go(nextUrl(params), { replace: true }); } catch (err) { msg($('#rMsg'), err.message); }
        });
        return;
      }
      // With email codes: send a code first; the account is created when the code is entered
      const start = () => api('/account/register/start', { method: 'POST', body });
      await busy(e.target.querySelector('button'), 'Sending your code…', async () => {
        try {
          const r = await start();
          const form = $('#rf'); const holder = document.createElement('div'); form.replaceWith(holder);
          $('.panel h1').textContent = 'Confirm your email';
          codeStep(holder, {
            email: r.email,
            verify: async (code) => { await api('/account/register/verify', { method: 'POST', body: { email: r.email, code } }); Z.toast('Welcome to Zeekaboo! Your account is ready.'); Z.go(nextUrl(params), { replace: true }); },
            resend: start,
            back: () => Z.go('/register', { replace: true }),
          });
        } catch (err) { msg($('#rMsg'), err.message); }
      });
    });
  }

  // ---------- forgot password ----------
  function forgot() {
    Z.setTitle('Forgot password');
    Z.app.innerHTML = box('Forgot your password?', "Enter your account email and we'll send you a link to choose a new password.",
      `<form id="ff" novalidate>${field('fEmail', 'Email', 'type="email" autocomplete="email" required maxlength="160"')}
      <button class="btn pink" type="submit">Send reset link</button><div id="fMsg" style="margin-top:12px"></div></form>
      <p style="margin:18px 0 0"><a href="/login">Back to log in</a></p>`);
    $('#ff').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $('#fEmail').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return msg($('#fMsg'), 'Please enter a valid email address.');
      await busy(e.target.querySelector('button'), 'Sending…', async () => {
        try { const r = await api('/account/forgot-password', { method: 'POST', body: { email } }); msg($('#fMsg'), r.message, true); } catch (err) { msg($('#fMsg'), err.message); }
      });
    });
  }

  // ---------- reset password (link from the email) ----------
  function reset(params) {
    Z.setTitle('Choose a new password');
    const token = params.get('token') || '';
    if (!token) { Z.app.innerHTML = box('Reset link missing', 'Please open the link from your email again, or ask for a new one.', '<a class="btn pink" href="/forgot-password">Get a new link</a>'); return; }
    Z.app.innerHTML = box('Choose a new password', '',
      `<form id="pf" novalidate>${field('p1', 'New password', 'type="password" autocomplete="new-password" required minlength="8"', '', 'At least 8 characters.')}
      ${field('p2', 'New password again', 'type="password" autocomplete="new-password" required')}
      <button class="btn pink" type="submit">Save new password</button><div id="pMsg" style="margin-top:12px"></div></form>`);
    $('#pf').addEventListener('submit', async (e) => {
      e.preventDefault();
      if ($('#p1').value.length < 8) return msg($('#pMsg'), 'Password must be at least 8 characters.');
      if ($('#p1').value !== $('#p2').value) return msg($('#pMsg'), 'The two passwords are not the same.');
      await busy(e.target.querySelector('button'), 'Saving…', async () => {
        try { await api('/account/reset-password', { method: 'POST', body: { token, password: $('#p1').value } }); Z.toast('Password changed'); Z.go('/account', { replace: true }); } catch (err) { msg($('#pMsg'), err.message); }
      });
    });
  }

  // ---------- my account ----------
  async function account(params) {
    Z.setTitle('My account');
    const me = await api('/account/me');
    if (!me.customer) return Z.go('/login?next=' + encodeURIComponent('/account' + (params.get('tab') ? '?tab=' + params.get('tab') : '')), { replace: true });
    const c = me.customer;
    const tab = ['orders', 'addresses', 'profile'].includes(params.get('tab')) ? params.get('tab') : 'orders';
    const tabs = [['orders', 'My orders'], ['addresses', 'Addresses'], ['profile', 'Profile & password']];
    Z.app.innerHTML = `<div class="wrap" style="padding-block:clamp(20px,3vw,36px) clamp(36px,5vw,64px)">
      <div class="crumbs"><a href="/">Home</a> / My account</div>
      <div class="acct-head"><h1 style="font-size:clamp(32px,4vw,46px)">Hi, ${esc(c.name.split(' ')[0])}!</h1><button class="btn ghost" type="button" id="logout">Log out</button></div>
      <nav class="acct-tabs" aria-label="My account">${tabs.map(([k, l]) => `<a class="btn ${k === tab ? 'pink' : 'ghost'}" href="/account?tab=${k}"${k === tab ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
      <div id="acct"></div></div>`;
    $('#logout').addEventListener('click', async () => { await api('/account/logout', { method: 'POST' }).catch(() => {}); Z.go('/', { replace: true }); });
    if (tab === 'orders') await ordersTab();
    else if (tab === 'addresses') await addressesTab(me.addresses);
    else profileTab(c);
  }

  async function ordersTab() {
    const { items } = await api('/account/orders');
    $('#acct').innerHTML = items.length ? `<div class="panel acct-orders"><table><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
      ${items.map((o) => `<tr><td><b>${esc(o.number)}</b></td><td>${date(o.created_at)}</td><td>${o.items || 0}</td><td>${rs(o.total)}</td>
        <td><span class="st st-${esc(o.status)}">${STATUS[o.status] || esc(o.status)}</span><br><small style="color:var(--soft)">${PAY[o.payment_status] || ''}</small></td>
        <td><a class="btn ghost" href="/order/${encodeURIComponent(o.number)}?t=${encodeURIComponent(o.token)}">View</a></td></tr>`).join('')}</tbody></table></div>`
      : `<div class="panel" style="padding:28px;text-align:center"><h2 style="font-size:26px">No orders yet</h2><p style="color:var(--soft)">Orders you place while logged in will show here.</p><a class="btn pink" href="/shop">Shop toys</a></div>`;
  }

  async function addressesTab(list) {
    const cities = Z.S.cities && Z.S.cities.length ? Z.S.cities : ['Karachi'];
    const draw = (items, edit = null) => {
      const a = edit || { label: 'Home', name: '', phone: '', city: 'Karachi', address: '', is_default: !items.length };
      $('#acct').innerHTML = `<div class="acct-grid">
        <div class="addr-list">${items.length ? items.map((x) => `<div class="panel addr"><b>${esc(x.label)}</b>${x.is_default ? ' <span class="badge" style="position:static;background:var(--teal)">Default</span>' : ''}
          <p>${esc(x.name)} · ${esc(x.phone)}<br>${esc(x.address)}, ${esc(x.city)}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" type="button" data-edit="${x.id}">Edit</button><button class="rm" type="button" data-del="${x.id}">Delete</button></div></div>`).join('')
    : '<div class="panel addr"><p style="margin:0;color:var(--soft)">No saved addresses yet. Add one and it will be filled in for you at checkout.</p></div>'}</div>
        <form class="panel addr-form" id="af" novalidate><h2 style="font-size:24px;margin:0 0 10px">${edit ? 'Edit address' : 'Add an address'}</h2>
          ${field('aLabel', 'Label', 'maxlength="40" placeholder="Home, Office…"', a.label)}
          ${field('aName', 'Full name', 'autocomplete="name" maxlength="80" required', a.name)}
          ${field('aPhone', 'Mobile number', 'type="tel" inputmode="tel" placeholder="03xx xxxxxxx" required', a.phone)}
          <div class="f"><label for="aCity">City</label><select id="aCity">${cities.map((x) => `<option${x === a.city ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
          <div class="f"><label for="aAddr">Full address</label><textarea id="aAddr" maxlength="300" placeholder="House no., street, area, landmark" required>${esc(a.address)}</textarea></div>
          <label class="chk"><input type="checkbox" id="aDef"${a.is_default ? ' checked' : ''}> Use as my default address</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pink" type="submit">${edit ? 'Save address' : 'Add address'}</button>${edit ? '<button class="btn ghost" type="button" id="aCancel">Cancel</button>' : ''}</div>
          <div id="aMsg" style="margin-top:12px"></div></form></div>`;
      $('#acct').querySelector('.addr-list').addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.edit) draw(items, items.find((x) => String(x.id) === b.dataset.edit));
        if (b.dataset.del && confirmBox()) { try { const r = await api('/account/addresses/' + b.dataset.del, { method: 'DELETE' }); Z.toast('Address deleted'); draw(r.items); } catch (err) { Z.toast(err.message); } }
      });
      if ($('#aCancel')) $('#aCancel').addEventListener('click', () => draw(items));
      $('#af').addEventListener('submit', async (e) => {
        e.preventDefault();
        const body = { label: $('#aLabel').value, name: $('#aName').value, phone: $('#aPhone').value, city: $('#aCity').value, address: $('#aAddr').value, is_default: $('#aDef').checked };
        await busy(e.target.querySelector('button[type=submit]'), 'Saving…', async () => {
          try { const r = await api('/account/addresses' + (edit ? '/' + edit.id : ''), { method: edit ? 'PUT' : 'POST', body }); Z.toast('Address saved'); draw(r.items); } catch (err) { msg($('#aMsg'), err.message); }
        });
      });
    };
    // Two-click delete without a browser pop-up
    let armed = null;
    function confirmBox() { const now = Date.now(); if (armed && now - armed < 4000) { armed = null; return true; } armed = now; Z.toast('Click Delete again to remove this address'); return false; }
    draw(list || []);
  }

  function profileTab(c) {
    $('#acct').innerHTML = `<div class="acct-grid">
      <form class="panel addr-form" id="prf" novalidate><h2 style="font-size:24px;margin:0 0 10px">Your details</h2>
        ${field('pName', 'Full name', 'autocomplete="name" maxlength="80" required', c.name)}
        ${field('pPhone', 'Mobile number', 'type="tel" inputmode="tel" placeholder="03xx xxxxxxx"', c.phone)}
        ${field('pEmail', 'Email', 'type="email" disabled', c.email, 'To change your email, please contact us.')}
        <button class="btn pink" type="submit">Save details</button><div id="prMsg" style="margin-top:12px"></div></form>
      <form class="panel addr-form" id="pwf" novalidate><h2 style="font-size:24px;margin:0 0 10px">Change password</h2>
        ${field('pw0', 'Current password', 'type="password" autocomplete="current-password" required')}
        ${field('pw1', 'New password', 'type="password" autocomplete="new-password" required minlength="8"', '', 'At least 8 characters.')}
        <button class="btn pink" type="submit">Change password</button><div id="pwMsg" style="margin-top:12px"></div></form></div>`;
    $('#prf').addEventListener('submit', async (e) => {
      e.preventDefault();
      await busy(e.target.querySelector('button'), 'Saving…', async () => {
        try { await api('/account/profile', { method: 'PUT', body: { name: $('#pName').value, phone: $('#pPhone').value } }); msg($('#prMsg'), 'Saved', true); } catch (err) { msg($('#prMsg'), err.message); }
      });
    });
    $('#pwf').addEventListener('submit', async (e) => {
      e.preventDefault();
      if ($('#pw1').value.length < 8) return msg($('#pwMsg'), 'New password must be at least 8 characters.');
      await busy(e.target.querySelector('button'), 'Saving…', async () => {
        try { await api('/account/password', { method: 'PUT', body: { current: $('#pw0').value, next: $('#pw1').value } }); e.target.reset(); msg($('#pwMsg'), 'Password changed', true); } catch (err) { msg($('#pwMsg'), err.message); }
      });
    });
  }

  Z.accountPage = async (which, params) => {
    if (which === 'login') return login(params);
    if (which === 'register') return register(params);
    if (which === 'forgot-password') return forgot();
    if (which === 'reset-password') return reset(params);
    return account(params);
  };
  void $$;
})(window.ZKS);
