// Cart prices, placing orders, order status changes and the stock rules that go with them.
//
// Stock rules:
//  - Stock is taken when an order is placed (inside a database transaction with the product rows locked),
//    so two customers can never buy the last unit at the same time (no overselling).
//  - Cancelling an order puts its stock back (once). Re-opening a cancelled order takes it again.
//  - Marking a payment "refunded" puts stock back too if the admin ticks "Return items to stock".
//  - Online (PayFast) orders not paid within 24 hours are cancelled automatically and their stock returned.
const { query, tx } = require('../db');
const { getSettings } = require('./settings');
const inventory = require('./inventory');
const { orderNumber, token, normalizePhone, str, int, isEmail, safeEqual } = require('../utils/helpers');
const { HttpError } = require('../utils/errors');

const STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['unpaid', 'awaiting_verification', 'paid', 'failed', 'refunded'];
const STATUS_LABEL = { pending: 'Order received', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
const PAYMENT_LABEL = { unpaid: 'Unpaid', awaiting_verification: 'Awaiting verification', paid: 'Paid', failed: 'Failed', refunded: 'Refunded' };

function methodLabel(m) {
  return { cod: 'Cash on Delivery', payfast: 'Card / JazzCash / Easypaisa (PayFast)', bank: 'Bank / wallet transfer' }[m] || m;
}

function paymentMethods(settings) {
  const config = require('../config');
  const p = settings.payments || {};
  const out = [];
  if (p.cod) out.push('cod');
  if (p.payfast && config.payfast.enabled) out.push('payfast');
  if (p.bank && settings.bankAccounts && settings.bankAccounts.trim()) out.push('bank');
  return out;
}

// What the customer sees at checkout: "Online payment" (paid on PayFast's own secure page – card numbers are typed
// there, never on this website), "Cash on Delivery", and "Bank transfer" (only listed once it is switched on and the
// account details are entered). Each option says whether it can be used right now, so the checkout can show it (and
// explain why it is not available yet) instead of hiding it.
const PAYMENT_OPTIONS = [
  { id: 'online', method: 'payfast', label: 'Online payment' },
  { id: 'cod', method: 'cod', label: 'Cash on Delivery' },
  { id: 'bank', method: 'bank', label: 'Bank transfer' },
];
// Choices sent by older checkout pages (still accepted)
const OLD_OPTIONS = { debit_card: 'online', credit_card: 'online', payfast: 'online' };
function paymentOptions(settings) {
  const ready = paymentMethods(settings);
  const p = settings.payments || {};
  // Switched off in Admin → Settings → not shown. Online payment switched on but no PayFast keys → shown as unavailable.
  // Bank transfer without account details → not shown (it has nothing to show the customer).
  return PAYMENT_OPTIONS.filter((o) => p[o.method] && (o.method !== 'bank' || ready.includes('bank')))
    .map((o) => ({ id: o.id, method: o.method, available: ready.includes(o.method) }));
}

// Provinces and territories of Pakistan (checkout address)
const PROVINCES = ['Sindh', 'Punjab', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Gilgit-Baltistan', 'Azad Jammu & Kashmir'];

function deliveryFee(settings, city, subtotalAfterDiscount) {
  const d = settings.delivery;
  if (d.freeOver && subtotalAfterDiscount >= d.freeOver) return 0;
  return String(city).toLowerCase() === 'karachi' ? int(d.karachiFee) : int(d.otherFee);
}

// Checks a coupon against a subtotal. Returns { coupon, discount }.
async function evaluateCoupon(client, code, subtotal, { lock = false } = {}) {
  const c = str(code, 40).toUpperCase();
  if (!c) return { coupon: null, discount: 0 };
  const r = await client.query(`SELECT * FROM coupons WHERE code=$1 ${lock ? 'FOR UPDATE' : ''}`, [c]);
  const cp = r.rows[0];
  const now = new Date();
  if (!cp || !cp.active) throw new HttpError('This coupon code is not valid.');
  if (cp.starts_at && new Date(cp.starts_at) > now) throw new HttpError('This coupon is not active yet.');
  if (cp.ends_at && new Date(cp.ends_at) < now) throw new HttpError('This coupon has expired.');
  if (cp.max_uses != null && cp.used >= cp.max_uses) throw new HttpError('This coupon has been fully used.');
  if (subtotal < cp.min_order) throw new HttpError(`This coupon needs a minimum order of Rs ${cp.min_order.toLocaleString('en-US')}.`);
  let discount = cp.type === 'percent' ? Math.floor((subtotal * cp.value) / 100) : cp.value;
  discount = Math.max(0, Math.min(discount, subtotal));
  return { coupon: cp, discount };
}

function cleanItems(items) {
  if (!Array.isArray(items) || !items.length) throw new HttpError('Your cart is empty.');
  const map = new Map();
  for (const it of items.slice(0, 50)) {
    const id = int(it && it.id); const qty = int(it && it.qty);
    if (id > 0 && qty > 0) map.set(id, Math.min(99, (map.get(id) || 0) + qty));
  }
  if (!map.size) throw new HttpError('Your cart is empty.');
  return map;
}

// Current price/stock for each cart line (prices always come from the database, never from the browser)
async function loadLines(client, items, { lock = false } = {}) {
  const map = cleanItems(items);
  const ids = [...map.keys()];
  const r = await client.query(
    `SELECT p.id, p.name, p.slug, p.sku, p.price, p.stock, p.active,
       (SELECT small FROM product_images i WHERE i.product_id=p.id ORDER BY position, id LIMIT 1) AS image
     FROM products p WHERE p.id = ANY($1) ORDER BY p.id ${lock ? 'FOR UPDATE' : ''}`, [ids]);
  const byId = new Map(r.rows.map((p) => [p.id, p]));
  return ids.map((id) => {
    const p = byId.get(id);
    if (!p || !p.active) throw new HttpError('A product in your cart is no longer available. Please remove it and try again.');
    return { id: p.id, name: p.name, slug: p.slug, sku: p.sku, price: p.price, stock: p.stock, image: p.image || '', qty: map.get(id) };
  });
}

async function quote({ items, city, coupon }) {
  const settings = await getSettings();
  const lines = await loadLines({ query }, items);
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  let discount = 0; let couponError = '';
  try { ({ discount } = await evaluateCoupon({ query }, coupon, subtotal)); } catch (e) { if (!e.expose) throw e; couponError = e.message; }
  const fee = lines.length ? deliveryFee(settings, city || 'Karachi', subtotal - discount) : 0;
  return { lines, subtotal, discount, couponError, deliveryFee: fee, total: subtotal - discount + fee };
}

const addEvent = (client, orderId, message) => client.query('INSERT INTO order_events(order_id, message) VALUES ($1,$2)', [orderId, String(message).slice(0, 500)]);
const addHistory = (client, orderId, field, from, to, { by = 'system', adminId = null, note = '' } = {}) => client.query(
  'INSERT INTO order_status_history(order_id, field, from_value, to_value, changed_by, admin_id, note) VALUES ($1,$2,$3,$4,$5,$6,$7)',
  [orderId, field, from || '', to, by, adminId, String(note || '').slice(0, 300)]);

async function orderWithItems(id) {
  const order = (await query('SELECT * FROM orders WHERE id=$1', [id])).rows[0];
  const items = (await query('SELECT * FROM order_items WHERE order_id=$1 ORDER BY id', [id])).rows;
  return { order, items };
}

// Places an order. Returns { order, items, duplicate }.
async function createOrder(input, { customerId = null } = {}) {
  const settings = await getSettings();
  const c = input.customer || {};
  // Checkout sends first/last name and the address in parts; older clients send name + one address line
  const structured = c.first_name !== undefined || c.street !== undefined;
  const firstName = str(c.first_name, 60);
  const lastName = str(c.last_name, 60);
  const name = structured ? str(`${firstName} ${lastName}`, 100) : str(c.name, 80);
  const phone = normalizePhone(c.phone);
  const email = str(c.email, 120).toLowerCase();
  const city = str(c.city, 60);
  const province = str(c.province, 60);
  const area = str(c.area, 120);
  const street = str(c.street, 200);
  const house = str(c.house, 80);
  const postal = str(c.postal_code, 10).replace(/\s/g, '');
  const address = structured
    ? str([house, street, area].filter(Boolean).join(', ') + `, ${province}${postal ? ' ' + postal : ''}`, 400)
    : str(c.address, 300);
  const notes = str(c.notes, 300);
  // payment_option (debit_card, credit_card, payfast…) is the choice the customer clicked; payment_method is how it is paid
  const optId = str(input.payment_option, 20);
  const option = PAYMENT_OPTIONS.find((o) => o.id === (OLD_OPTIONS[optId] || optId));
  const method = option ? option.method : str(input.payment_method, 20);
  const key = str(input.idempotency_key, 64).replace(/[^\w-]/g, '') || null;

  if (structured) {
    if (firstName.length < 2) throw new HttpError('Please enter your first name.');
    if (lastName.length < 1) throw new HttpError('Please enter your last name.');
  } else if (name.length < 2) throw new HttpError('Please enter your name.');
  if (!phone) throw new HttpError('Please enter a valid mobile number (03xx xxxxxxx).');
  if (structured ? !isEmail(email) : (email && !isEmail(email))) throw new HttpError('Please enter a valid email address.');
  if (!city || !settings.cities.includes(city)) throw new HttpError('Please choose your city.');
  if (structured) {
    if (!PROVINCES.includes(province)) throw new HttpError('Please choose your province.');
    if (area.length < 2) throw new HttpError('Please enter your area (e.g. Gulshan-e-Iqbal Block 13).');
    if (street.length < 3) throw new HttpError('Please enter your street address.');
    if (postal && !/^\d{5}$/.test(postal)) throw new HttpError('Postal code should be 5 digits (or leave it empty).');
  } else if (address.length < 8) throw new HttpError('Please enter your full address.');
  if (!paymentMethods(settings).includes(method)) throw new HttpError('Please choose a payment method.');

  // Same checkout submitted twice (double click, slow network, page refresh): return the first order
  if (key) {
    const prev = (await query('SELECT id FROM orders WHERE idempotency_key=$1', [key])).rows[0];
    if (prev) return { ...(await orderWithItems(prev.id)), duplicate: true };
  }

  try {
    const created = await tx(async (client) => {
      const lines = await loadLines(client, input.items, { lock: true });
      for (const l of lines) {
        if (l.stock < l.qty) throw new HttpError(l.stock > 0 ? `Only ${l.stock} left of "${l.name}". Please lower the quantity.` : `"${l.name}" is out of stock.`, 409);
      }
      const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
      const { coupon, discount } = await evaluateCoupon(client, input.coupon, subtotal, { lock: true });
      const fee = deliveryFee(settings, city, subtotal - discount);
      const total = subtotal - discount + fee;

      let orderId = null;
      for (let attempt = 0; attempt < 6 && !orderId; attempt++) {
        // PostgreSQL aborts a transaction after any error, so each attempt runs inside a savepoint that can be rolled back
        await client.query('SAVEPOINT order_insert');
        try {
          const r = await client.query(
            `INSERT INTO orders (number, access_token, idempotency_key, customer_id, status, payment_method, payment_status, customer_name, phone, email, city, address, notes,
               subtotal, discount, delivery_fee, total, coupon_code, first_name, last_name, country, province, area, street_address, house, postal_code, shipping_method)
             VALUES ($1,$2,$3,$4,'pending',$5,'unpaid',$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'Pakistan',$19,$20,$21,$22,$23,'standard') RETURNING id`,
            [orderNumber(), token(24), key, customerId, method, name, phone, email, city, address, notes, subtotal, discount, fee, total, coupon ? coupon.code : '',
              firstName, lastName, province, area, street, house, postal]);
          orderId = r.insertId;
          await client.query('RELEASE SAVEPOINT order_insert');
        } catch (e) {
          await client.query('ROLLBACK TO SAVEPOINT order_insert');
          // Same order number by chance → try another number. Same checkout key → the order already exists (handled below).
          if (e.code !== 'ER_DUP_ENTRY' || /idempotency/.test(e.message)) throw e;
        }
      }
      if (!orderId) throw new Error('Could not create a unique order number');

      for (const l of lines) {
        await client.query('INSERT INTO order_items(order_id, product_id, name, sku, price, qty, image) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [orderId, l.id, l.name, l.sku, l.price, l.qty, l.image]);
        await inventory.adjust(client, l.id, -l.qty, 'order', { orderId, note: 'Sold' });
      }
      if (coupon) await client.query('UPDATE coupons SET used = used + 1 WHERE id=$1', [coupon.id]);
      await client.query('INSERT INTO payments(order_id, provider, amount, status) VALUES ($1,$2,$3,$4)', [orderId, method, total, 'pending']);
      await addEvent(client, orderId, `Order placed (${method === 'payfast' ? 'Online payment via PayFast' : methodLabel(method)})`);
      await addHistory(client, orderId, 'status', '', 'pending', { by: customerId ? 'customer' : 'system', note: customerId ? 'Placed by registered customer' : 'Placed as guest' });
      return orderId;
    });
    return { ...(await orderWithItems(created)), duplicate: false };
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY' && key) {
      const prev = (await query('SELECT id FROM orders WHERE idempotency_key=$1', [key])).rows[0];
      if (prev) return { ...(await orderWithItems(prev.id)), duplicate: true };
    }
    throw e;
  }
}

// Puts an order's items back into stock (only once per cancellation)
async function restoreStock(client, orderId, reason = 'cancel', adminId = null) {
  const r = await client.query('UPDATE orders SET stock_restored=TRUE WHERE id=$1 AND stock_restored=FALSE', [orderId]);
  if (!r.rowCount) return false;
  const items = (await client.query('SELECT product_id, qty FROM order_items WHERE order_id=$1 AND product_id IS NOT NULL', [orderId])).rows;
  for (const i of items) await inventory.adjust(client, i.product_id, i.qty, reason, { orderId, adminId, note: reason === 'refund' ? 'Refunded order returned to stock' : 'Order cancelled' });
  return true;
}

// Takes stock again when a cancelled order is re-opened (fails if there is not enough stock any more)
async function takeStockAgain(client, orderId, adminId = null) {
  const r = await client.query('UPDATE orders SET stock_restored=FALSE WHERE id=$1 AND stock_restored=TRUE', [orderId]);
  if (!r.rowCount) return false;
  const items = (await client.query('SELECT product_id, qty FROM order_items WHERE order_id=$1 AND product_id IS NOT NULL', [orderId])).rows;
  for (const i of items) await inventory.adjust(client, i.product_id, -i.qty, 'order', { orderId, adminId, note: 'Cancelled order re-opened' });
  return true;
}

// Keeps the payments table in step with the order's payment status
async function syncPayment(client, order, status, { transactionId = '', verified = false } = {}) {
  const map = { unpaid: 'pending', awaiting_verification: 'awaiting_verification', paid: 'paid', failed: 'failed', refunded: 'refunded' };
  const p = (await client.query('SELECT id FROM payments WHERE order_id=$1 ORDER BY id DESC LIMIT 1', [order.id])).rows[0];
  if (p) {
    await client.query(`UPDATE payments SET status=$2, verified=$3, transaction_id=CASE WHEN $4 <> '' THEN $4 ELSE transaction_id END, updated_at=NOW() WHERE id=$1`,
      [p.id, map[status], verified, transactionId]);
  } else {
    await client.query('INSERT INTO payments(order_id, provider, amount, status, transaction_id, verified) VALUES ($1,$2,$3,$4,$5,$6)',
      [order.id, order.payment_method, order.total, map[status], transactionId, verified]);
  }
}

// Admin changes an order. Returns { order, items, statusChanged, paymentChanged, newStatus, newPayment }.
async function updateOrder(orderId, { status, payment_status: pay, note, restock }, admin) {
  if (status && !STATUSES.includes(status)) throw new HttpError('Unknown order status.');
  if (pay && !PAYMENT_STATUSES.includes(pay)) throw new HttpError('Unknown payment status.');
  const res = await tx(async (c) => {
    const o = (await c.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [orderId])).rows[0];
    if (!o) throw new HttpError('Order not found', 404);
    const by = { by: 'admin', adminId: admin.id };
    let statusChanged = false; let paymentChanged = false;
    if (status && status !== o.status) {
      const extra = [];
      if (status === 'cancelled' && await restoreStock(c, o.id, 'cancel', admin.id)) extra.push('stock returned');
      if (o.status === 'cancelled' && status !== 'cancelled' && await takeStockAgain(c, o.id, admin.id)) extra.push('stock taken again');
      await c.query('UPDATE orders SET status=$2, updated_at=NOW() WHERE id=$1', [o.id, status]);
      await addHistory(c, o.id, 'status', o.status, status, { ...by, note });
      await addEvent(c, o.id, `Status: ${STATUS_LABEL[status]}${extra.length ? ` (${extra.join(', ')})` : ''}`);
      statusChanged = true;
    }
    if (pay && pay !== o.payment_status) {
      await c.query('UPDATE orders SET payment_status=$2, updated_at=NOW() WHERE id=$1', [o.id, pay]);
      await syncPayment(c, o, pay, { verified: pay === 'paid' });
      await addHistory(c, o.id, 'payment_status', o.payment_status, pay, { ...by, note });
      let extra = '';
      if (pay === 'refunded' && restock && await restoreStock(c, o.id, 'refund', admin.id)) extra = ' (items returned to stock)';
      await addEvent(c, o.id, `Payment: ${PAYMENT_LABEL[pay]}${extra}`);
      paymentChanged = true;
    }
    if (note) await addEvent(c, o.id, `Note: ${str(note, 300)}`);
    return { statusChanged, paymentChanged };
  });
  return { ...(await orderWithItems(orderId)), ...res, newStatus: status, newPayment: pay };
}

// Online payment confirmed by a correctly signed gateway message
async function markPaidByGateway(orderId, transactionId, provider) {
  return tx(async (c) => {
    const o = (await c.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [orderId])).rows[0];
    if (!o || o.payment_status === 'paid') return false;
    await c.query("UPDATE orders SET payment_status='paid', payment_ref=$2, updated_at=NOW() WHERE id=$1", [o.id, str(transactionId, 100)]);
    await syncPayment(c, o, 'paid', { transactionId: str(transactionId, 100), verified: true });
    await addHistory(c, o.id, 'payment_status', o.payment_status, 'paid', { by: 'gateway', note: `${provider} transaction ${transactionId}` });
    if (o.status === 'cancelled') await addHistory(c, o.id, 'status', 'cancelled', 'cancelled', { by: 'gateway', note: 'Payment arrived after the order was cancelled – re-open the order or refund the customer' });
    if (o.status === 'pending') {
      await c.query("UPDATE orders SET status='confirmed' WHERE id=$1", [o.id]);
      await addHistory(c, o.id, 'status', 'pending', 'confirmed', { by: 'gateway' });
    }
    await addEvent(c, o.id, `Paid online via ${provider} (transaction ${transactionId || '-'})`);
    return true;
  });
}

async function markFailedByGateway(orderId, info) {
  return tx(async (c) => {
    const o = (await c.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [orderId])).rows[0];
    if (!o || o.payment_status === 'paid' || o.payment_status === 'failed') return false;
    await c.query("UPDATE orders SET payment_status='failed', updated_at=NOW() WHERE id=$1", [o.id]);
    await syncPayment(c, o, 'failed');
    await addHistory(c, o.id, 'payment_status', o.payment_status, 'failed', { by: 'gateway', note: info });
    await addEvent(c, o.id, `Online payment not completed${info ? ` (${info})` : ''}`);
    return true;
  });
}

// Customer sent bank transfer details
async function addTransferProof(order, ref, proof) {
  await tx(async (c) => {
    if (proof) await c.query('INSERT INTO payment_proofs(order_id, mime, data) VALUES ($1,$2,$3)', [order.id, proof.mime, proof.data]);
    await c.query("UPDATE orders SET payment_ref = CASE WHEN $2 <> '' THEN $2 ELSE payment_ref END, payment_status='awaiting_verification', updated_at=NOW() WHERE id=$1", [order.id, ref]);
    await syncPayment(c, order, 'awaiting_verification', { transactionId: ref });
    if (order.payment_status !== 'awaiting_verification') await addHistory(c, order.id, 'payment_status', order.payment_status, 'awaiting_verification', { by: 'customer', note: ref ? `Ref ${ref}` : 'Screenshot sent' });
    await addEvent(c, order.id, `Payment details sent by customer${ref ? ` (ref ${ref})` : ''}`);
  });
}

// Unpaid online orders older than 24 hours are cancelled and their stock is returned
async function cancelStaleOnlineOrders() {
  const stale = await query(`SELECT id FROM orders WHERE payment_method='payfast' AND payment_status IN ('unpaid','failed')
    AND status='pending' AND created_at < (NOW() - INTERVAL '24 hours') LIMIT 100`);
  const cancelled = [];
  for (const { id } of stale.rows) {
    const done = await tx(async (c) => {
      const o = (await c.query('SELECT status FROM orders WHERE id=$1 FOR UPDATE', [id])).rows[0];
      if (!o || o.status !== 'pending') return false;
      await restoreStock(c, id, 'cancel');
      await c.query("UPDATE orders SET status='cancelled', updated_at=NOW() WHERE id=$1", [id]);
      await addHistory(c, id, 'status', 'pending', 'cancelled', { note: 'Online payment not completed within 24 hours' });
      await addEvent(c, id, 'Cancelled automatically: online payment not completed within 24 hours (stock returned)');
      return true;
    });
    if (done) cancelled.push(id);
  }
  return cancelled;
}

function publicOrder(o, items, events, proof) {
  return {
    number: o.number, status: o.status, statusLabel: STATUS_LABEL[o.status] || o.status,
    payment_method: o.payment_method, paymentLabel: methodLabel(o.payment_method), payment_status: o.payment_status,
    payment_ref: o.payment_ref, proofUploaded: Boolean(proof),
    customer_name: o.customer_name, phone: o.phone, email: o.email, city: o.city, address: o.address, notes: o.notes,
    province: o.province || '', area: o.area || '', postal_code: o.postal_code || '', shipping_method: o.shipping_method || 'standard',
    subtotal: o.subtotal, discount: o.discount, delivery_fee: o.delivery_fee, total: o.total, coupon_code: o.coupon_code,
    created_at: o.created_at, items, events,
  };
}

// An order as the customer may see it (needs the private key from their order link)
async function getOrderPublic(number, accessToken) {
  const o = (await query('SELECT * FROM orders WHERE number=$1', [str(number, 40)])).rows[0];
  if (!o || !accessToken || !safeEqual(o.access_token, accessToken)) return null;
  const items = (await query('SELECT name, price, qty, image FROM order_items WHERE order_id=$1 ORDER BY id', [o.id])).rows;
  const events = (await query('SELECT message, created_at FROM order_events WHERE order_id=$1 ORDER BY id', [o.id])).rows;
  const proof = (await query('SELECT COUNT(*) AS n FROM payment_proofs WHERE order_id=$1', [o.id])).rows[0].n > 0;
  return publicOrder(o, items, events, proof);
}

module.exports = {
  PROVINCES,
  STATUSES, PAYMENT_STATUSES, STATUS_LABEL, PAYMENT_LABEL, methodLabel, paymentMethods, paymentOptions, PAYMENT_OPTIONS, deliveryFee, evaluateCoupon,
  quote, createOrder, updateOrder, restoreStock, takeStockAgain, markPaidByGateway, markFailedByGateway, addTransferProof,
  cancelStaleOnlineOrders, getOrderPublic, publicOrder, addEvent, addHistory, orderWithItems,
};
