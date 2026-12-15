/* Zeekaboo store – order confirmation / status page: thank-you message, status steps,
   payment status, bank-transfer details with screenshot upload, order updates and items. */
(function (Z) {
  'use strict';
  const { $, esc, rs, api } = Z;
  const STEPS = [['pending', 'Placed'], ['confirmed', 'Confirmed'], ['packed', 'Packed'], ['shipped', 'On the way'], ['delivered', 'Delivered']];

  async function orderPage(number, params) {
    const BOOT = Z.BOOT; const mascot = Z.state.mascot;
    Z.setTitle('Your order');
    const t = params.get('t') || '';
    const { order: o, bankAccounts } = await api(`/orders/${encodeURIComponent(number)}?t=${encodeURIComponent(t)}`);
    const isNew = params.get('new') === '1'; const pay = params.get('pay');
    const paid = o.payment_status === 'paid';
    // the cart is emptied only when the order is really done (online payment confirmed, or cash on delivery / bank)
    if (paid || o.payment_method !== 'payfast') Z.orderDone(o.number);
    const cartKept = !paid && o.payment_method === 'payfast' && Z.getPending() && Z.getPending().number === o.number && Z.cartCount() > 0;
    let banner;
    if (o.status === 'cancelled') banner = ['bad', 'This order was cancelled', 'Please contact us if you have any questions.'];
    else if (pay === 'fail' && !paid) banner = ['bad', 'Payment was not completed', `Nothing was charged. Your order is saved${cartKept ? ' and your toys are still in your cart' : ''} – you can try paying again below.`];
    else if (pay === 'ok' && paid) banner = ['ok', `Thank you, ${o.customer_name.split(' ')[0]}! Payment received`, `Order ${o.number} is confirmed. We will message you when it ships.`];
    else if (pay === 'ok') banner = ['warn', 'We are confirming your payment', 'This can take a minute. Refresh this page shortly.'];
    else if (isNew) banner = ['ok', `Thank you, ${o.customer_name.split(' ')[0]}!`, o.payment_method === 'bank' ? `Order ${o.number} is saved. Please send the payment using the details below.` : `Order ${o.number} is placed. We will call you to confirm.`];
    const stepIdx = STEPS.findIndex((s) => s[0] === o.status);
    const retry = o.payment_method === 'payfast' && !paid && o.status !== 'cancelled' && BOOT.paymentMethods.includes('payfast');
    const payStatus = { unpaid: o.payment_method === 'cod' ? 'Pay on delivery' : 'Not paid yet', awaiting_verification: 'We are checking your payment', paid: 'Paid', failed: 'Payment failed', refunded: 'Refunded' }[o.payment_status] || o.payment_status;
    Z.app.innerHTML = `<div class="wrap" style="padding-top:clamp(20px,3vw,36px)">
      ${banner ? `<div class="banner ${banner[0]}" role="status"><div class="m" data-mascot>${mascot}</div><div><h1>${esc(banner[1])}</h1><p>${esc(banner[2])}</p></div></div>` : `<div class="phead" style="padding-top:0"><h1>Order ${esc(o.number)}</h1></div>`}
      <div class="ord"><div style="display:grid;gap:20px">
        <div class="panel"><h2>Order ${esc(o.number)}</h2>
          ${o.status === 'cancelled' ? '<p class="msg err">Cancelled</p>' : `<ol class="steps">${STEPS.map((s, i) => `<li class="${i <= stepIdx ? 'on' : ''}">${s[1]}</li>`).join('')}</ol>`}
          <dl class="kv" style="margin-top:14px"><dt>Placed</dt><dd>${new Date(o.created_at).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })}</dd>
          <dt>Payment</dt><dd>${esc(o.paymentLabel)} · <b>${esc(payStatus)}</b></dd>
          <dt>Deliver to</dt><dd>${esc(o.customer_name)}, ${esc(o.phone)}<br>${esc(o.address)}, ${esc(o.city)}</dd>
          ${o.notes ? `<dt>Note</dt><dd>${esc(o.notes)}</dd>` : ''}</dl>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px">
            ${retry ? `<a class="btn pink" href="/pay/payfast/${encodeURIComponent(o.number)}?t=${encodeURIComponent(t)}">Pay ${rs(o.total)} now</a>` : ''}
            <a class="btn ghost" href="/page/contact">Questions? Contact us</a>
            ${retry ? '' : '<a class="btn ghost" href="/shop">Continue shopping</a>'}</div>
          <p style="font-size:14px;color:var(--soft);margin:14px 0 0">Save this page's link to check your order any time, or use <a href="/track">Track order</a> with your order number and mobile number.</p>
        </div>
        ${o.payment_method === 'bank' && o.status !== 'cancelled' && !paid ? `<div class="panel" id="bankPanel"><h2>Pay by bank or wallet transfer</h2>
          <p style="margin:0">Send <b>${rs(o.total)}</b> to any of these accounts and use <b>${esc(o.number)}</b> as the reference:</p>
          <div class="bankbox">${esc(bankAccounts)}</div>
          ${o.payment_status === 'awaiting_verification' ? '<div class="msg ok">Thanks! We received your payment details and will confirm soon. You can send more details below if needed.</div>' : ''}
          <form id="proofForm" style="margin-top:12px"><div class="f"><label for="pRef">Transaction ID</label><input id="pRef" name="ref" maxlength="80" placeholder="e.g. 0123456789"></div>
            <div class="f"><label for="pImg">Payment screenshot (optional)</label><input id="pImg" name="image" type="file" accept="image/*" style="padding:10px"></div>
            <button class="btn pink" type="submit">Send payment details</button><div id="proofMsg" style="margin-top:10px"></div></form></div>` : ''}
        ${o.events && o.events.length ? `<div class="panel"><h2>Updates</h2><ul class="events">${o.events.map((ev) => `<li>${esc(ev.message)}<time>${new Date(ev.created_at).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })}</time></li>`).join('')}</ul></div>` : ''}
      </div>
      <div class="sum panel" style="background:#fff">
        <h2 style="font-size:24px;margin:0 0 6px">Items</h2>
        ${o.items.map((i) => `<div class="li"><span>${esc(i.name)} × ${i.qty}</span><span>${rs(i.price * i.qty)}</span></div>`).join('')}
        <hr style="border:0;border-top:1px solid var(--line);width:100%">
        <div class="li"><span>Subtotal</span><span>${rs(o.subtotal)}</span></div>
        ${o.discount ? `<div class="li"><span>Discount${o.coupon_code ? ' (' + esc(o.coupon_code) + ')' : ''}</span><span>− ${rs(o.discount)}</span></div>` : ''}
        <div class="li"><span>Delivery</span><span>${o.delivery_fee ? rs(o.delivery_fee) : 'Free'}</span></div>
        <div class="li tot" style="font-weight:800"><span>Total</span><span>${rs(o.total)}</span></div>
      </div></div></div>`;
    if (isNew || pay) Z.R.replace(`/order/${encodeURIComponent(o.number)}?t=${encodeURIComponent(t)}${pay ? '&pay=' + pay : ''}`);
    // Bank transfer: send transaction ID / screenshot
    const pf = $('#proofForm');
    if (pf) pf.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(pf); fd.append('t', t);
      if (!fd.get('ref').trim() && !(fd.get('image') && fd.get('image').size)) { $('#proofMsg').innerHTML = '<div class="msg err">Please enter the transaction ID or attach a screenshot.</div>'; return; }
      const b = pf.querySelector('button'); b.disabled = true; b.textContent = 'Sending…';
      try { await api(`/orders/${encodeURIComponent(o.number)}/proof`, { method: 'POST', body: fd }); Z.toast('Payment details sent'); Z.render(); } catch (err) { $('#proofMsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; b.disabled = false; b.textContent = 'Send payment details'; }
    });
  }

  Z.orderPage = orderPage;
})(window.ZKS);
