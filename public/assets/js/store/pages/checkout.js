/* Zeekaboo store – checkout: delivery form with checks, city-based delivery fee, discount code,
   payment options (Cash on Delivery, card/wallet through PayFast, bank/wallet transfer) and placing the order.
   Sections: 1 contact, 2 shipping address (Pakistan), 3 shipping method, 4 payment method, and the order summary. */
(function (Z) {
  'use strict';
  const { $, esc, rs, api } = Z;

  let checkoutRefresh = null;
  // When the cart changes (from the cart drawer) while on checkout, work out the total again
  window.addEventListener('zk-cart-changed', () => { if (Z.R.path() === '/checkout' && checkoutRefresh) checkoutRefresh(); });

  async function checkout() {
    const S = Z.S; const BOOT = Z.BOOT; const METHOD = Z.METHOD; const cartLines = Z.cartLines;
    Z.setTitle('Checkout');
    if (!cartLines().length) {
      Z.app.innerHTML = `<div class="wrap notfound"><div class="m" data-mascot>${Z.state.mascot}</div><h1>Your cart is empty</h1><p style="color:var(--soft)">Add some toys first, then come back to check out.</p><a class="btn pink" href="/shop">Shop toys</a></div>`;
      return;
    }
    // Payment choices: every option switched on in Admin → Settings. Options that are not set up yet (PayFast keys or
    // bank details missing) are shown but cannot be picked, so customers know they are coming.
    const options = BOOT.paymentOptions || BOOT.paymentMethods.map((m) => ({ id: m, method: m, available: true }));
    const usable = options.filter((o) => o.available);
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('zk-customer') || '{}') || {}; } catch (e) { /* ignore */ }
    // Logged-in customers: fill in their details and offer their saved addresses
    let me = { customer: null, addresses: [] };
    try { me = await Z.api('/account/me'); } catch (e) { /* guest checkout still works */ }
    const addrs = me.addresses || [];
    if (me.customer) {
      const def = addrs.find((a) => a.is_default) || addrs[0];
      const split = (n) => { const p = String(n || '').trim().split(/\s+/); return { first_name: p[0] || '', last_name: p.slice(1).join(' ') }; };
      saved = def ? { ...saved, ...split(def.name), phone: def.phone, city: def.city, street: saved.street || def.address, email: me.customer.email }
        : { ...saved, ...(saved.first_name ? {} : split(me.customer.name)), phone: saved.phone || me.customer.phone, email: me.customer.email };
    }
    const acctBox = me.customer
      ? `<div class="co-acct">Logged in as <b>${esc(me.customer.name)}</b> · <a href="/account">My account</a>${addrs.length > 1 ? `<label class="sr" for="cSaved">Saved address</label><select id="cSaved">${addrs.map((a) => `<option value="${a.id}"${a.is_default ? ' selected' : ''}>${esc(a.label)} – ${esc(a.address)}, ${esc(a.city)}</option>`).join('')}</select>` : ''}</div>`
      : '<div class="co-acct">Have an account? <a href="/login?next=%2Fcheckout">Log in</a> for faster checkout – or just continue as a guest.</div>';
    // One key per checkout visit: if the same order is sent twice, the server returns the first one
    const orderKey = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
    const cities = S.cities && S.cities.length ? S.cities : ['Karachi'];
    const provinces = BOOT.provinces || ['Sindh', 'Punjab', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Gilgit-Baltistan', 'Azad Jammu & Kashmir'];
    // Picks the province for well-known cities (the customer can still change it)
    const CITY_PROVINCE = { Karachi: 'Sindh', Hyderabad: 'Sindh', Sukkur: 'Sindh', Lahore: 'Punjab', Rawalpindi: 'Punjab', Faisalabad: 'Punjab', Multan: 'Punjab', Sialkot: 'Punjab', Gujranwala: 'Punjab', Bahawalpur: 'Punjab', Islamabad: 'Islamabad Capital Territory', Peshawar: 'Khyber Pakhtunkhwa', Abbottabad: 'Khyber Pakhtunkhwa', Quetta: 'Balochistan', Gilgit: 'Gilgit-Baltistan', Muzaffarabad: 'Azad Jammu & Kashmir' };
    const startCity = saved.city || 'Karachi';
    if (!saved.province && CITY_PROVINCE[startCity]) saved.province = CITY_PROVINCE[startCity];
    const D = S.delivery || {};
    const fee = (n) => (n ? rs(n) : 'Free');
    const shipText = `Karachi ${fee(D.karachiFee)} · other cities ${fee(D.otherFee)}${D.freeOver ? ` · free on orders over ${rs(D.freeOver)}` : ''}`;
    const v = (k) => esc(saved[k] || '');
    const CARD = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#2A1650" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>';
    const PAYICON = {
      debit_card: CARD, credit_card: CARD,
      cod: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0E6E69" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 10v4M18 10v4"/></svg>',
      payfast: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#7254C4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18h4"/></svg>',
      bank: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#C25700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>',
    };
    const PAYINFO = {
      cod: '<p>Pay in cash to the rider when your order arrives. Your order is confirmed straight away; payment shows as <b>Unpaid</b> until it is collected.</p>',
      debit_card: '<p>After you place the order you go to <b>PayFast’s secure payment page</b> (a State Bank of Pakistan-licensed gateway) and enter your <b>debit card</b> there (Visa or Mastercard).</p><p>Your card number and CVV are typed on PayFast’s page only: this website never sees or stores them. Your order is marked <b>Paid</b> only after PayFast confirms the payment.</p>',
      credit_card: '<p>After you place the order you go to <b>PayFast’s secure payment page</b> (a State Bank of Pakistan-licensed gateway) and enter your <b>credit card</b> there (Visa or Mastercard).</p><p>Your card number and CVV are typed on PayFast’s page only: this website never sees or stores them. Your order is marked <b>Paid</b> only after PayFast confirms the payment.</p>',
      payfast: '<p>After you place the order you go to <b>PayFast’s secure payment page</b> to pay with <b>JazzCash, Easypaisa or your bank account</b> (cards are accepted there too).</p><p>Your order is marked <b>Paid</b> only after PayFast confirms the payment.</p>',
      bank: `<p>Send the order total to one of these accounts, with your order number as the reference:</p><pre class="bankinfo">${esc(BOOT.bankAccounts || 'Our account details are shown after you place the order.')}</pre><p>After placing the order you can add the transaction ID or a screenshot on your order page. Payment shows as <b>Unpaid</b> until we check it.</p>`,
    };
    Z.app.innerHTML = `<div class="wrap" style="padding-block:clamp(20px,3vw,36px) clamp(36px,5vw,64px)">
      <div class="crumbs"><a href="/">Home</a> / Checkout</div><h1 style="font-size:clamp(32px,4vw,46px);margin-bottom:18px">Checkout</h1>
      <form class="co panel" id="coForm" novalidate>
        <div>
          ${acctBox}
          <section class="co-sec" aria-labelledby="h-contact">
            <h2 id="h-contact"><span class="stepn">1</span>Contact information</h2>
            <div class="row2">
              <div class="f"><label for="cFirst">First name</label><input id="cFirst" name="first_name" autocomplete="given-name" required maxlength="60" value="${v('first_name')}"><span class="err">Please enter your first name</span></div>
              <div class="f"><label for="cLast">Last name</label><input id="cLast" name="last_name" autocomplete="family-name" required maxlength="60" value="${v('last_name')}"><span class="err">Please enter your last name</span></div>
            </div>
            <div class="row2">
              <div class="f"><label for="cEmail">Email address</label><input id="cEmail" name="email" type="email" autocomplete="email" required maxlength="120" value="${v('email')}"><span class="err">Please enter a valid email address</span><span class="hint">Your order confirmation is sent here.</span></div>
              <div class="f"><label for="cPhone">Mobile number</label><input id="cPhone" name="phone" type="tel" inputmode="tel" placeholder="03xx xxxxxxx" autocomplete="tel" required value="${v('phone')}"><span class="err">Please enter a valid Pakistani mobile number (03xx xxxxxxx)</span><span class="hint">We call or WhatsApp you on this number about delivery.</span></div>
            </div>
          </section>
          <section class="co-sec" aria-labelledby="h-ship">
            <h2 id="h-ship"><span class="stepn">2</span>Shipping address</h2>
            <div class="row2">
              <div class="f"><label for="cCountry">Country</label><select id="cCountry" name="country" disabled><option>Pakistan</option></select><span class="hint">We deliver within Pakistan.</span></div>
              <div class="f"><label for="cProv">Province</label><select id="cProv" name="province" required><option value="">Choose province</option>${provinces.map((p) => `<option${p === (saved.province || 'Sindh') ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select><span class="err">Please choose your province</span></div>
            </div>
            <div class="row2">
              <div class="f"><label for="cCity">City</label><select id="cCity" name="city">${cities.map((c) => `<option${c === (saved.city || 'Karachi') ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
              <div class="f"><label for="cArea">Area</label><input id="cArea" name="area" autocomplete="address-level3" required maxlength="120" placeholder="e.g. Gulshan-e-Iqbal Block 13" value="${v('area')}"><span class="err">Please enter your area</span></div>
            </div>
            <div class="f"><label for="cStreet">Street address</label><input id="cStreet" name="street" autocomplete="address-line1" required maxlength="200" placeholder="Street, road, nearby landmark" value="${v('street')}"><span class="err">Please enter your street address</span></div>
            <div class="row2">
              <div class="f"><label for="cHouse">House / apartment no. <small>(optional)</small></label><input id="cHouse" name="house" autocomplete="address-line2" maxlength="80" placeholder="House 12, Flat B-4" value="${v('house')}"></div>
              <div class="f"><label for="cPostal">Postal code <small>(optional)</small></label><input id="cPostal" name="postal_code" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="75300" value="${v('postal_code')}"><span class="err">Postal code should be 5 digits</span></div>
            </div>
            <div class="f"><label for="cNote">Delivery instructions <small>(optional)</small></label><textarea id="cNote" name="notes" maxlength="300" placeholder="Gift wrap, best time to deliver, call before coming…"></textarea></div>
            ${me.customer ? '<label class="chk"><input type="checkbox" id="cSave"' + (addrs.length ? '' : ' checked') + '> Save this address to my account</label>' : ''}
          </section>
          <section class="co-sec" aria-labelledby="h-method">
            <h2 id="h-method"><span class="stepn">3</span>Shipping method</h2>
            <div class="pay ship"><label><input type="radio" name="ship" value="standard" checked><span>Standard delivery<small>${esc(shipText)}</small></span></label></div>
          </section>
          <section class="co-sec" aria-labelledby="h-pay">
            <h2 id="h-pay"><span class="stepn">4</span>Payment method</h2>
            ${usable.length ? `<div class="pay" role="radiogroup" aria-labelledby="h-pay">${options.map((o) => { const t = Z.PAYOPT[o.id] || METHOD[o.method] || [o.id, '']; return `<label${o.available ? '' : ' class="off"'}><input type="radio" name="pay" value="${o.id}" data-method="${o.method}"${o.id === usable[0].id ? ' checked' : ''}${o.available ? '' : ' disabled'}><span class="pi">${PAYICON[o.id] || PAYICON[o.method] || ''}</span><span>${esc(t[0])}${o.method === 'payfast' && o.id !== 'payfast' ? '<span class="cardnets" aria-label="Visa and Mastercard"><i>VISA</i><i>Mastercard</i></span>' : ''}<small>${o.available ? esc(t[1]) : 'Not available yet – coming soon.'}</small></span></label>`; }).join('')}</div>
            <div class="payinfo" id="payInfo" aria-live="polite"></div>`
    : '<div class="msg err">Online ordering is paused right now. Please order on WhatsApp.</div>'}
          </section>
        </div>
        <div class="sum" id="sum"><div class="loading" style="padding:20px">Working out your total…</div></div>
      </form></div>`;
    let couponCode = ''; let quote = null; let busy = false;
    const items = () => cartLines().map((l) => ({ id: l.id, qty: l.qty }));

    // Gets the latest prices, delivery fee and discount
    async function refresh() {
      try {
        quote = await api('/cart/quote', { method: 'POST', body: { items: items(), city: $('#cCity').value, coupon: couponCode } });
        // keep the saved cart in step with live prices and stock
        const cart = Z.state.cart;
        quote.lines.forEach((l) => { if (cart.info[l.id]) { cart.info[l.id].price = l.price; cart.info[l.id].stock = l.stock; cart.info[l.id].name = l.name; } });
        Z.saveCart();
        drawSum();
      } catch (e) {
        $('#sum').innerHTML = `<div class="msg err">${esc(e.message)}</div><a class="btn ghost" href="/shop">Back to shop</a><button class="btn pink" type="button" id="fixCart">Edit cart</button>`;
        $('#fixCart').addEventListener('click', Z.openCart);
      }
    }
    // Order summary box (items, discount code, totals, Place order button)
    function drawSum() {
      const q = quote; const stockIssues = q.lines.filter((l) => l.qty > l.stock);
      const cart = Z.state.cart;
      $('#sum').innerHTML = `<h2 style="font-size:24px;margin:0 0 6px">Your order</h2>
        ${q.lines.map((l) => { const info = cart.info[l.id] || {}; return `<div class="li"><span class="ln">${Z.thumb({ ...info, image: l.image || info.image })}<span><b>${esc(l.name)}</b><small class="each">${l.qty} × ${rs(l.price)}</small></span></span><span>${rs(l.price * l.qty)}</span></div>`; }).join('')}
        ${stockIssues.map((l) => `<div class="msg err">${l.stock > 0 ? `Only ${l.stock} of "${esc(l.name)}" left.` : `"${esc(l.name)}" is out of stock.`} Please update your cart.</div>`).join('')}
        <hr style="border:0;border-top:1px solid var(--line);width:100%">
        <div class="coupon"><label class="sr" for="cCode">Discount code</label><input id="cCode" placeholder="Discount code" value="${esc(couponCode)}" maxlength="40"><button type="button" id="cApply">${couponCode ? 'Change' : 'Apply'}</button></div>
        ${q.couponError ? `<div class="msg err">${esc(q.couponError)}</div>` : couponCode && q.discount ? `<div class="msg ok">Code ${esc(couponCode)} applied</div>` : ''}
        <div class="li"><span>Subtotal</span><span>${rs(q.subtotal)}</span></div>
        ${q.discount ? `<div class="li" style="color:#0E6E69;font-weight:800"><span>Discount</span><span>− ${rs(q.discount)}</span></div>` : ''}
        <div class="li"><span>Shipping (standard, ${esc($('#cCity').value)})</span><span>${q.deliveryFee ? rs(q.deliveryFee) : 'Free'}</span></div>
        <div class="li tot" style="font-weight:800"><span>Total</span><span>${rs(q.total)}</span></div>
        ${S.delivery.freeOver && q.deliveryFee ? `<div class="note">Add ${rs(S.delivery.freeOver - (q.subtotal - q.discount))} more for free delivery!</div>` : ''}
        <button class="btn pink" type="submit" id="placeBtn"${!usable.length || stockIssues.length ? ' disabled' : ''}>Place order</button>
        <p class="secure" id="payNote"></p>
        <div class="formerr" id="formErr"></div>
        <button class="rm" type="button" id="editCart" style="justify-self:center">Edit cart</button>`;
      $('#cApply').addEventListener('click', () => { couponCode = $('#cCode').value.trim().toUpperCase(); refresh(); });
      $('#cCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#cApply').click(); } });
      $('#editCart').addEventListener('click', Z.openCart);
      payNote();
    }
    function payNote() {
      const sel = $('input[name=pay]:checked'); const id = sel ? sel.value : ''; const m = sel ? sel.dataset.method : ''; const el = $('#payNote'); const btn = $('#placeBtn');
      if ($('#payInfo')) $('#payInfo').innerHTML = PAYINFO[id] || PAYINFO[m] || '';
      if (!el) return;
      el.textContent = m === 'payfast' ? 'You will go to PayFast’s secure page to pay. We never see your card details.' : m === 'bank' ? 'After placing the order you will see our account details again on your order page.' : 'Pay in cash when your order arrives.';
      btn.textContent = m === 'payfast' ? `Continue to pay ${rs(quote ? quote.total : 0)}` : 'Place order';
    }
    $('#cCity').addEventListener('change', () => { const p = CITY_PROVINCE[$('#cCity').value]; if (p) $('#cProv').value = p; refresh(); });
    if ($('#cSaved')) $('#cSaved').addEventListener('change', (e) => {
      const a = addrs.find((x) => String(x.id) === e.target.value); if (!a) return;
      const parts = String(a.name || '').trim().split(/\s+/); $('#cFirst').value = parts[0] || ''; $('#cLast').value = parts.slice(1).join(' ');
      $('#cPhone').value = a.phone; $('#cStreet').value = a.address;
      if ([...$('#cCity').options].some((o) => o.value === a.city)) { $('#cCity').value = a.city; if (CITY_PROVINCE[a.city]) $('#cProv').value = CITY_PROVINCE[a.city]; refresh(); }
      if ($('#cSave')) $('#cSave').checked = false;
    });
    $('#coForm').addEventListener('change', (e) => { if (e.target.name === 'pay') payNote(); });
    checkoutRefresh = () => { if (!cartLines().length) checkout(); else refresh(); };

    // Form checks and placing the order
    $('#coForm').addEventListener('submit', async (e) => {
      e.preventDefault(); if (busy || !quote) return;
      const f = e.target; let ok = true;
      const check = (id, valid) => { const box = $('#' + id).closest('.f'); box.classList.toggle('bad', !valid); if (!valid && ok) { $('#' + id).focus(); ok = false; } };
      const phone = $('#cPhone').value.replace(/[\s-]/g, '');
      const val = (id) => $('#' + id).value.trim();
      check('cFirst', val('cFirst').length >= 2);
      check('cLast', val('cLast').length >= 1);
      check('cEmail', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('cEmail')));
      check('cPhone', /^(\+92|0092|92|0)?3\d{9}$/.test(phone));
      check('cProv', Boolean(val('cProv')));
      check('cArea', val('cArea').length >= 2);
      check('cStreet', val('cStreet').length >= 3);
      check('cPostal', !val('cPostal') || /^\d{5}$/.test(val('cPostal')));
      if (!ok) return;
      const customer = {
        first_name: val('cFirst'), last_name: val('cLast'), email: val('cEmail'), phone,
        country: 'Pakistan', province: val('cProv'), city: f.city.value, area: val('cArea'), street: val('cStreet'), house: val('cHouse'), postal_code: val('cPostal'),
        notes: val('cNote'),
      };
      const fullAddress = [customer.house, customer.street, customer.area].filter(Boolean).join(', ');
      try { localStorage.setItem('zk-customer', JSON.stringify({ ...customer, notes: undefined })); } catch (err) { /* ignore */ }
      busy = true; const btn = $('#placeBtn'); btn.disabled = true; btn.textContent = 'Placing your order…'; $('#formErr').innerHTML = '';
      try {
        const sel = $('input[name=pay]:checked');
        const r = await api('/orders', { method: 'POST', body: { customer, items: items(), coupon: couponCode, payment_option: sel.value, payment_method: sel.dataset.method, idempotency_key: orderKey } });
        if ($('#cSave') && $('#cSave').checked) {
          await api('/account/addresses', { method: 'POST', body: { label: 'Home', name: `${customer.first_name} ${customer.last_name}`, phone: customer.phone, city: customer.city, address: fullAddress } }).catch(() => {});
        }
        Z.clearCart();
        if (r.next.startsWith('/pay/')) Z.R.external(r.next);
        else Z.go(r.next + '&new=1', { replace: true });
      } catch (err) {
        busy = false; btn.disabled = false; payNote();
        $('#formErr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`;
        if (err.status === 409 || /stock|available/i.test(err.message)) refresh();
      }
    });
    refresh();
  }

  Z.checkout = checkout;
})(window.ZKS);
