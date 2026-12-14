// Payment methods the shop can offer. Each provider says whether it is ready to use.
//  cod     – Cash on Delivery. Always available when switched on in Admin → Settings.
//  bank    – Bank / wallet transfer. Available when switched on AND account details are entered in Settings.
//            The customer sends the transaction ID / screenshot; an admin checks it and marks the order paid.
//  payfast – Online payment (card, JazzCash, Easypaisa) through PayFast Pakistan. Available only when
//            PAYFAST_MERCHANT_ID and PAYFAST_SECURED_KEY are set. Paid only after a verified PayFast response.
// To add another gateway, create services/payments/<name>.js with the same shape as payfast.js and
// add it here, in services/orders.js (paymentMethods) and in routes/payments.routes.js.
const config = require('../../config');
const payfast = require('./payfast');

const providers = {
  cod: { label: 'Cash on Delivery', online: false, ready: () => true },
  bank: { label: 'Bank / wallet transfer', online: false, ready: (s) => Boolean(s.bankAccounts && s.bankAccounts.trim()) },
  payfast: { label: 'Card / JazzCash / Easypaisa (PayFast)', online: true, ready: () => config.payfast.enabled, gateway: payfast },
};

function status(settings) {
  return Object.fromEntries(Object.entries(providers).map(([k, p]) => [k, { label: p.label, switchedOn: Boolean(settings.payments && settings.payments[k]), ready: p.ready(settings) }]));
}

module.exports = { providers, status, payfast };
