// Online payment (PayFast): send the customer to PayFast, then receive the signed result.
// An order is marked paid ONLY when PayFast's validation_hash checks out with our secured key.
const config = require('../config');
const { query } = require('../db');
const payfast = require('../services/payments/payfast');
const orders = require('../services/orders');
const notify = require('../services/notifications');
const { esc, str, safeEqual, rs } = require('../utils/helpers');

const orderPath = (o, extra = '') => `/pages/order.html?no=${encodeURIComponent(o.number)}&t=${encodeURIComponent(o.access_token)}${extra}`;

function page(title, body) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="robots" content="noindex"><link rel="icon" type="image/svg+xml" href="/assets/icons/favicon.svg">
<link rel="stylesheet" href="/assets/fonts/fonts.css"><link rel="stylesheet" href="/assets/css/store/theme.css"><link rel="stylesheet" href="/assets/css/store/base.css"><link rel="stylesheet" href="/assets/css/store/pages.css"><link rel="stylesheet" href="/assets/css/store/premium.css"></head>
<body class="paypage"><main class="paybox"><img src="/assets/images/logo.svg" alt="Zeekaboo" width="180" height="66" style="display:block;margin:0 auto 18px;height:auto">${body}</main><script src="/assets/js/autosubmit.js" defer></script></body></html>`;
}

// Step 1: get a PayFast token and post the customer's browser to PayFast
exports.start = async (req, res) => {
  const o = (await query('SELECT * FROM orders WHERE number=$1', [str(req.params.number, 40)])).rows[0];
  const t = String(req.query.t || '');
  if (!o || !safeEqual(o.access_token, t)) return res.status(404).send(page('Order not found', '<h1>Order not found</h1><p><a class="btn pink" href="/">Back to shop</a></p>'));
  const back = orderPath(o);
  if (o.payment_status === 'paid' || o.payment_method !== 'payfast' || o.status === 'cancelled') return res.redirect(back);
  if (!config.payfast.enabled) {
    return res.status(503).send(page('Online payment unavailable', `<h1>Online payment is not available right now</h1><p>Your order <b>${esc(o.number)}</b> is saved. Please contact us to pay another way.</p><p><a class="btn pink" href="${esc(back)}">View order</a></p>`));
  }
  let accessToken;
  try {
    accessToken = await payfast.getAccessToken(o.number, o.total);
  } catch (e) {
    console.error('PayFast token failed:', e.message);
    await query('INSERT INTO payment_logs(order_id, provider, kind, valid, payload) VALUES ($1,$2,$3,$4,$5)', [o.id, 'payfast', 'token_error', false, { message: e.message }]);
    return res.status(502).send(page('Payment error', `<h1>We could not reach the payment gateway</h1><p>Your order <b>${esc(o.number)}</b> is saved. Please try again in a minute.</p><p><a class="btn pink" href="/pay/payfast/${encodeURIComponent(o.number)}?t=${encodeURIComponent(o.access_token)}">Try again</a> <a class="btn ghost" href="${esc(back)}">View order</a></p>`));
  }
  await query('INSERT INTO payment_logs(order_id, provider, kind, valid, payload) VALUES ($1,$2,$3,$4,$5)', [o.id, 'payfast', 'redirect', true, { amount: o.total }]);
  const fields = payfast.checkoutFields(o, accessToken);
  const inputs = Object.entries(fields).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join('');
  res.set('Cache-Control', 'no-store');
  res.send(page('Redirecting to payment…', `<h1>Taking you to secure payment…</h1><p>Order <b>${esc(o.number)}</b> · ${rs(o.total)}</p>
<form id="autosubmit" method="post" action="${esc(payfast.checkoutUrl())}">${inputs}<button class="btn pink" type="submit">Continue to payment</button></form>`));
};

async function applyResult(params, kind) {
  const v = payfast.verifyResponse(params);
  const o = (await query('SELECT * FROM orders WHERE number=$1', [str(v.basketId, 40)])).rows[0];
  await query('INSERT INTO payment_logs(order_id, provider, kind, valid, payload) VALUES ($1,$2,$3,$4,$5)', [o ? o.id : null, 'payfast', kind, v.valid, params]);
  if (!o || !v.valid) return { order: o, v };
  if (v.success) {
    // The amount PayFast reports (when it sends one) must match the order total
    const amt = params.transaction_amount || params.TRANSACTION_AMOUNT || params.txnamt || params.TXNAMT;
    if (amt !== undefined && Math.round(Number(amt)) !== o.total) {
      await orders.markFailedByGateway(o.id, `amount mismatch: paid ${amt}, order ${o.total}`);
      return { order: o, v: { ...v, success: false } };
    }
    if (await orders.markPaidByGateway(o.id, v.transactionId, 'PayFast')) notify.paymentConfirmed((await query('SELECT * FROM orders WHERE id=$1', [o.id])).rows[0]);
  } else {
    await orders.markFailedByGateway(o.id, `${v.errCode} ${v.message}`.trim());
  }
  return { order: o, v };
}

// Step 2: the customer comes back from PayFast (success or failure)
exports.return = async (req, res) => {
  const { order, v } = await applyResult({ ...req.query, ...(req.body || {}) }, 'return');
  if (!order || !v.valid) return res.redirect('/pages/order-tracking.html?payment=unverified');
  res.redirect(orderPath(order, `&pay=${v.success ? 'ok' : 'fail'}`));
};

// Step 3: PayFast's server-to-server notification (IPN / CHECKOUT_URL)
exports.ipn = async (req, res) => {
  const { v } = await applyResult({ ...req.query, ...(req.body || {}) }, 'ipn');
  res.status(v.valid ? 200 : 400).json({ received: true, valid: v.valid });
};
