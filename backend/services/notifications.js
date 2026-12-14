// Order and account notifications (email, plus WhatsApp templates if configured).
// Every function is "fire and forget": a failed email never stops an order from being placed.
const config = require('../config');
const mailer = require('./mailer');
const whatsapp = require('./whatsapp');
const { getSettings } = require('./settings');
const { esc, rs } = require('../utils/helpers');
const { STATUS_LABEL, PAYMENT_LABEL, methodLabel } = require('./orders');

const orderLink = (o) => `${config.baseUrl}/pages/order.html?no=${encodeURIComponent(o.number)}&t=${encodeURIComponent(o.access_token)}`;
const adminOrderLink = (o) => `${config.baseUrl}/admin/order.html?id=${o.id}`;

function itemsTable(order, items) {
  const rows = items.map((i) => `<tr><td style="padding:6px 0">${esc(i.name)} × ${i.qty}</td><td style="text-align:right">${rs(i.price * i.qty)}</td></tr>`).join('');
  return `<table style="width:100%;border-collapse:collapse;margin:8px 0 12px">${rows}
  <tr><td style="padding-top:8px;border-top:1px solid #eee">Subtotal</td><td style="text-align:right;padding-top:8px;border-top:1px solid #eee">${rs(order.subtotal)}</td></tr>
  ${order.discount ? `<tr><td>Discount${order.coupon_code ? ` (${esc(order.coupon_code)})` : ''}</td><td style="text-align:right">− ${rs(order.discount)}</td></tr>` : ''}
  <tr><td>Delivery</td><td style="text-align:right">${order.delivery_fee ? rs(order.delivery_fee) : 'Free'}</td></tr>
  <tr><td><b>Total</b></td><td style="text-align:right"><b>${rs(order.total)}</b></td></tr></table>
  <p style="margin:0">${esc(order.customer_name)} · ${esc(order.phone)}<br>${esc(order.address)}, ${esc(order.city)}</p>
  <p>Payment: ${esc(methodLabel(order.payment_method))} – ${esc(PAYMENT_LABEL[order.payment_status] || order.payment_status)}</p>`;
}

// Notifications are sent after the response (on Cloudflare the Worker waits for them with ctx.waitUntil)
const run = (p) => require('../platform').background(p.catch((e) => console.error('Notification failed:', e.message)));

function orderPlaced(order, items) {
  return run((async () => {
    const s = await getSettings();
    const bank = order.payment_method === 'bank' && s.bankAccounts ? `<p><b>Please send ${rs(order.total)}</b> to one of these accounts with <b>${esc(order.number)}</b> as the reference, then add the transaction ID on your order page:</p><pre style="background:#FFF4D6;padding:12px;border-radius:10px;white-space:pre-wrap;font-family:inherit">${esc(s.bankAccounts)}</pre>` : '';
    await Promise.all([
      mailer.send(config.smtp.adminTo || s.email, `New order ${order.number} · ${rs(order.total)}`,
        mailer.layout('New order received', `<p>Order <b>${esc(order.number)}</b></p>${itemsTable(order, items)}${mailer.button(adminOrderLink(order), 'Open in admin panel')}`, s.storeName)),
      mailer.send(order.email, `Your ${s.storeName} order ${order.number}`,
        mailer.layout(`Thank you, ${order.customer_name.split(' ')[0]}!`, `<p>We received your order <b>${esc(order.number)}</b>. We will call or WhatsApp you to confirm it.</p>${bank}${itemsTable(order, items)}${mailer.button(orderLink(order), 'View your order')}`, s.storeName)),
      whatsapp.sendTemplate(order.phone, config.whatsapp.templateOrder, [order.customer_name.split(' ')[0], order.number, rs(order.total)]),
    ]);
  })());
}

function statusChanged(order, status) {
  return run((async () => {
    const s = await getSettings();
    const label = STATUS_LABEL[status] || status;
    const cancelled = status === 'cancelled';
    const heading = cancelled ? 'Your order was cancelled' : `Your order is ${label.toLowerCase()}`;
    const body = cancelled
      ? `<p>Order <b>${esc(order.number)}</b> has been cancelled. If you already paid, we will contact you about the refund. Questions? Just reply or message us on WhatsApp.</p>`
      : `<p>Order <b>${esc(order.number)}</b>: <b>${esc(label)}</b>.</p>`;
    await Promise.all([
      mailer.send(order.email, `Order ${order.number}: ${label}`, mailer.layout(heading, body + mailer.button(orderLink(order), 'View your order'), s.storeName)),
      whatsapp.sendTemplate(order.phone, config.whatsapp.templateStatus, [order.customer_name.split(' ')[0], order.number, label]),
    ]);
  })());
}

function paymentConfirmed(order) {
  return run((async () => {
    const s = await getSettings();
    await Promise.all([
      mailer.send(order.email, `Payment received for order ${order.number}`,
        mailer.layout('Payment received – thank you!', `<p>We received <b>${rs(order.total)}</b> for order <b>${esc(order.number)}</b>. We will let you know when it ships.</p>${mailer.button(orderLink(order), 'View your order')}`, s.storeName)),
      mailer.send(config.smtp.adminTo || s.email, `Payment received: ${order.number} · ${rs(order.total)}`,
        mailer.layout('Payment received', `<p>Order <b>${esc(order.number)}</b> is now paid (${esc(methodLabel(order.payment_method))}).</p>${mailer.button(adminOrderLink(order), 'Open in admin panel')}`, s.storeName)),
    ]);
  })());
}

function transferProofSent(order) {
  return run((async () => {
    const s = await getSettings();
    await mailer.send(config.smtp.adminTo || s.email, `Check payment: ${order.number}`,
      mailer.layout('Bank transfer to check', `<p>The customer sent payment details for order <b>${esc(order.number)}</b> (${rs(order.total)}). Please check your account and mark the payment as paid.</p>${mailer.button(adminOrderLink(order), 'Open in admin panel')}`, s.storeName));
  })());
}

function passwordReset(customer, tokenValue) {
  return run((async () => {
    const s = await getSettings();
    const link = `${config.baseUrl}/pages/reset-password.html?token=${encodeURIComponent(tokenValue)}`;
    await mailer.send(customer.email, `Reset your ${s.storeName} password`,
      mailer.layout('Reset your password', `<p>Hi ${esc(customer.name.split(' ')[0])}, we got a request to reset your password. The link works for 1 hour.</p>${mailer.button(link, 'Choose a new password')}<p style="color:#8a80a3;font-size:13px">If you did not ask for this, you can ignore this email.</p>`, s.storeName));
  })());
}

function welcome(customer) {
  return run((async () => {
    const s = await getSettings();
    await mailer.send(customer.email, `Welcome to ${s.storeName}!`,
      mailer.layout(`Welcome, ${customer.name.split(' ')[0]}!`, `<p>Your account is ready. You can now save addresses, check out faster and see all your orders in one place.</p>${mailer.button(`${config.baseUrl}/pages/account.html`, 'Go to my account')}`, s.storeName));
  })());
}

module.exports = { orderPlaced, statusChanged, paymentConfirmed, transferProofSent, passwordReset, welcome, orderLink };
