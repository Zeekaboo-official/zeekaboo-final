// PayFast Pakistan (APPS) hosted checkout – cards, JazzCash, Easypaisa and bank accounts.
// Needs PAYFAST_MERCHANT_ID and PAYFAST_SECURED_KEY from PayFast (see docs/PAYMENT_GATEWAYS.md).
// An order is only marked paid after PayFast's signed response (validation_hash) checks out on the server.
// Flow: 1) server gets an ACCESS_TOKEN  2) customer's browser posts a form to PayFast
//       3) PayFast sends the customer back to SUCCESS_URL / FAILURE_URL and calls CHECKOUT_URL (IPN)
// Credentials come from PayFast after merchant sign-up: MERCHANT_ID and SECURED_KEY.
const crypto = require('crypto');
const config = require('../../config');

const pf = config.payfast;

function pad(n) { return String(n).padStart(2, '0'); }
// Order date in Pakistan time, as PayFast expects (YYYY-MM-DD HH:MM:SS)
function orderDate(d = new Date()) {
  const k = new Date(d.getTime() + 5 * 3600 * 1000);
  return `${k.getUTCFullYear()}-${pad(k.getUTCMonth() + 1)}-${pad(k.getUTCDate())} ${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}:${pad(k.getUTCSeconds())}`;
}

async function getAccessToken(basketId, amount) {
  const body = new URLSearchParams({
    MERCHANT_ID: pf.merchantId,
    SECURED_KEY: pf.securedKey,
    BASKET_ID: basketId,
    TXNAMT: String(amount),
    CURRENCY_CODE: 'PKR',
  });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(`${pf.baseUrl}/Ecommerce/api/Transaction/GetAccessToken`, {
      method: 'POST', body, signal: ctrl.signal,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Zeekaboo-Store' },
    });
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch { /* not JSON */ }
    const tokenValue = data.ACCESS_TOKEN || data.access_token;
    if (!tokenValue) throw new Error(`PayFast token error (${res.status}): ${text.slice(0, 200)}`);
    return tokenValue;
  } finally {
    clearTimeout(timer);
  }
}

// Fields the customer's browser posts to PayFast.
function checkoutFields(order, accessToken) {
  return {
    MERCHANT_ID: pf.merchantId,
    MERCHANT_NAME: pf.merchantName,
    TOKEN: accessToken,
    PROCCODE: '00',
    TXNAMT: String(order.total),
    CUSTOMER_MOBILE_NO: order.phone,
    CUSTOMER_EMAIL_ADDRESS: order.email || '',
    SIGNATURE: crypto.randomBytes(8).toString('hex') + '-' + order.number,
    VERSION: 'MERCHANT-CART-0.1',
    TXNDESC: `Zeekaboo order ${order.number}`,
    SUCCESS_URL: `${config.baseUrl}/pay/payfast/return`,
    FAILURE_URL: `${config.baseUrl}/pay/payfast/return`,
    BASKET_ID: order.number,
    ORDER_DATE: orderDate(new Date(order.created_at)),
    CHECKOUT_URL: `${config.baseUrl}/pay/payfast/ipn`,
    CURRENCY_CODE: 'PKR',
    TRAN_TYPE: 'ECOMM_PURCHASE',
  };
}

function checkoutUrl() {
  return `${pf.baseUrl}/Ecommerce/api/Transaction/PostTransaction`;
}

// PayFast signs its response: validation_hash = sha256(basket_id|secured_key|merchant_id|err_code)
function verifyResponse(params) {
  const basketId = params.basket_id || params.BASKET_ID || '';
  const errCode = params.err_code || params.ERR_CODE || '';
  const given = String(params.validation_hash || params.VALIDATION_HASH || '').toLowerCase();
  const expected = crypto.createHash('sha256').update(`${basketId}|${pf.securedKey}|${pf.merchantId}|${errCode}`).digest('hex');
  const valid = Boolean(given) && given.length === expected.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  return {
    valid,
    basketId,
    success: valid && (errCode === '000' || errCode === '00'),
    errCode,
    message: params.err_msg || params.ERR_MSG || '',
    transactionId: params.transaction_id || params.TRANSACTION_ID || '',
  };
}

module.exports = { getAccessToken, checkoutFields, checkoutUrl, verifyResponse };
