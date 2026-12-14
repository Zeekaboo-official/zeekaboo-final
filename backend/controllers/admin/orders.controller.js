// Admin: orders – list, CSV export, details, payment screenshots and updates.
const { query, json } = require('../../db');
const orders = require('../../services/orders');
const notify = require('../../services/notifications');
const { str, int } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

function filters(q) {
  const params = []; const where = [];
  if (q.status) { params.push(str(q.status, 20)); where.push(`o.status=$${params.length}`); }
  if (q.payment_status) { params.push(str(q.payment_status, 30)); where.push(`o.payment_status=$${params.length}`); }
  if (q.customer) { params.push(int(q.customer)); where.push(`o.customer_id=$${params.length}`); }
  if (q.q) {
    params.push(`%${str(q.q, 80).replace(/[%_\\]/g, (m) => '\\' + m)}%`);
    where.push(`(o.number ILIKE $${params.length} OR o.customer_name ILIKE $${params.length} OR o.phone ILIKE $${params.length} OR o.city ILIKE $${params.length} OR o.email ILIKE $${params.length})`);
  }
  const day = (v, plus = 0) => { const d = new Date(`${str(v, 10)}T00:00:00+05:00`); return Number.isNaN(d.getTime()) ? null : new Date(d.getTime() + plus * 86400000); };
  if (q.from && day(q.from)) { params.push(day(q.from)); where.push(`o.created_at >= $${params.length}`); }
  if (q.to && day(q.to)) { params.push(day(q.to, 1)); where.push(`o.created_at < $${params.length}`); }
  return { params, w: where.length ? 'WHERE ' + where.join(' AND ') : '' };
}

exports.list = async (req, res) => {
  const { params, w } = filters(req.query);
  const page = Math.max(1, int(req.query.page, 1)); const limit = 50;
  const [rows, count] = await Promise.all([
    query(`SELECT o.id, o.number, o.customer_name, o.phone, o.city, o.total, o.status, o.payment_method, o.payment_status, o.created_at, o.customer_id,
      (SELECT CAST(SUM(qty) AS INTEGER) FROM order_items i WHERE i.order_id=o.id) AS items FROM orders o ${w} ORDER BY o.created_at DESC, o.id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
    query(`SELECT COUNT(*) AS n FROM orders o ${w}`, params),
  ]);
  res.json({ items: rows.rows, total: count.rows[0].n, page, limit });
};

exports.csv = async (req, res) => {
  const { params, w } = filters(req.query);
  const r = await query(`SELECT o.number, o.created_at, o.customer_name, o.phone, o.email, o.city, o.address, o.status, o.payment_method, o.payment_status, o.payment_ref,
    o.subtotal, o.discount, o.delivery_fee, o.total, o.coupon_code, CASE WHEN o.customer_id IS NULL THEN 'guest' ELSE 'account' END AS customer_type,
    (SELECT STRING_AGG(CONCAT(name, ' x', qty), '; ' ORDER BY i.id) FROM order_items i WHERE i.order_id=o.id) AS items
    FROM orders o ${w} ORDER BY o.created_at DESC LIMIT 20000`, params);
  const cols = ['number', 'created_at', 'customer_name', 'phone', 'email', 'city', 'address', 'items', 'status', 'payment_method', 'payment_status', 'payment_ref', 'subtotal', 'discount', 'delivery_fee', 'total', 'coupon_code', 'customer_type'];
  const cell = (v) => {
    let s = v instanceof Date ? v.toISOString() : String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stops spreadsheet formulas
    return `"${s.replace(/"/g, '""')}"`;
  };
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="zeekaboo-orders-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.set('Cache-Control', 'no-store');
  res.send('\ufeff' + [cols.join(','), ...r.rows.map((row) => cols.map((c) => cell(row[c])).join(','))].join('\r\n'));
};

exports.get = async (req, res) => {
  const id = int(req.params.id);
  const o = (await query('SELECT * FROM orders WHERE id=$1', [id])).rows[0];
  if (!o) throw new HttpError('Order not found', 404);
  const [items, events, proofs, logs, history, payments, customer] = await Promise.all([
    query('SELECT i.*, p.slug, p.stock FROM order_items i LEFT JOIN products p ON p.id=i.product_id WHERE order_id=$1 ORDER BY i.id', [id]),
    query('SELECT message, created_at FROM order_events WHERE order_id=$1 ORDER BY id DESC', [id]),
    query('SELECT id, created_at FROM payment_proofs WHERE order_id=$1 ORDER BY id', [id]),
    query('SELECT kind, valid, payload, created_at FROM payment_logs WHERE order_id=$1 ORDER BY id DESC LIMIT 20', [id]),
    query('SELECT h.field, h.from_value, h.to_value, h.changed_by, h.note, h.created_at, a.name AS admin FROM order_status_history h LEFT JOIN admins a ON a.id=h.admin_id WHERE order_id=$1 ORDER BY h.id DESC', [id]),
    query('SELECT provider, amount, status, transaction_id, verified, created_at, updated_at FROM payments WHERE order_id=$1 ORDER BY id DESC', [id]),
    o.customer_id ? query('SELECT id, name, email, phone FROM customers WHERE id=$1', [o.customer_id]) : { rows: [] },
  ]);
  res.json({
    order: o, items: items.rows, events: events.rows, proofs: proofs.rows, history: history.rows, payments: payments.rows, customer: customer.rows[0] || null,
    logs: logs.rows.map((l) => ({ ...l, payload: json(l.payload, {}) })), methodLabel: orders.methodLabel(o.payment_method),
  });
};

exports.proof = async (req, res) => {
  const r = await query('SELECT mime, data FROM payment_proofs WHERE id=$1 AND order_id=$2', [int(req.params.proofId), int(req.params.id)]);
  if (!r.rows[0]) return res.status(404).end();
  res.set('Content-Type', r.rows[0].mime);
  res.set('Cache-Control', 'private, no-store');
  res.send(r.rows[0].data);
};

exports.update = async (req, res) => {
  const b = req.body || {};
  const r = await orders.updateOrder(int(req.params.id), {
    status: b.status ? str(b.status, 20) : null, payment_status: b.payment_status ? str(b.payment_status, 30) : null,
    note: str(b.note, 300), restock: Boolean(b.restock),
  }, req.admin);
  if (r.statusChanged) notify.statusChanged(r.order, r.newStatus);
  if (r.paymentChanged && r.newPayment === 'paid') notify.paymentConfirmed(r.order);
  res.json({ ok: true });
};
