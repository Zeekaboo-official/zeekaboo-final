// Admin: registered customers.
const { query } = require('../../db');
const { str, int } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');
const newsletter = require('../../services/newsletter');
const contact = require('../../services/contact');
const reviews = require('../../services/reviews');

exports.list = async (req, res) => {
  const params = []; const where = [];
  if (req.query.q) {
    params.push(`%${str(req.query.q, 80).replace(/[%_\\]/g, (m) => '\\' + m)}%`);
    where.push(`(c.name ILIKE $${params.length} OR c.email ILIKE $${params.length} OR c.phone ILIKE $${params.length})`);
  }
  if (['active', 'blocked'].includes(req.query.status)) { params.push(req.query.status); where.push(`c.status=$${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, int(req.query.page, 1)); const limit = 50;
  const [rows, count] = await Promise.all([
    query(`SELECT c.id, c.name, c.email, c.phone, c.status, c.created_at, c.last_login_at,
        (SELECT COUNT(*) FROM orders o WHERE o.customer_id=c.id) AS orders,
        (SELECT COALESCE(SUM(total),0) FROM orders o WHERE o.customer_id=c.id AND o.status<>'cancelled') AS spent
      FROM customers c ${w} ORDER BY c.id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
    query(`SELECT COUNT(*) AS n FROM customers c ${w}`, params),
  ]);
  res.json({ items: rows.rows, total: count.rows[0].n, page, limit });
};

exports.get = async (req, res) => {
  const id = int(req.params.id);
  const c = (await query('SELECT id, name, email, phone, status, created_at, last_login_at FROM customers WHERE id=$1', [id])).rows[0];
  if (!c) throw new HttpError('Customer not found', 404);
  const [addresses, orders] = await Promise.all([
    query('SELECT id, label, name, phone, city, address, is_default FROM customer_addresses WHERE customer_id=$1 ORDER BY is_default DESC, id', [id]),
    query(`SELECT id, number, total, status, payment_method, payment_status, created_at,
      (SELECT CAST(SUM(qty) AS INTEGER) FROM order_items i WHERE i.order_id=orders.id) AS items FROM orders WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 200`, [id]),
  ]);
  res.json({ customer: c, addresses: addresses.rows, orders: orders.rows, spent: orders.rows.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0) });
};

// Block / unblock an account. Blocked customers are logged out on their next click and cannot log in; their orders stay.
exports.setStatus = async (req, res) => {
  const status = req.body.status === 'blocked' ? 'blocked' : 'active';
  const r = await query('UPDATE customers SET status=$2, updated_at=NOW() WHERE id=$1', [int(req.params.id), status]);
  if (!r.rowCount) throw new HttpError('Customer not found', 404);
  res.json({ ok: true, status });
};

// Newsletter subscribers (footer "Stay in the Loop!" form)
exports.subscribers = async (req, res) => {
  res.json(await newsletter.list({ q: req.query.q, page: Math.max(1, int(req.query.page, 1)) }));
};

exports.subscribersCsv = async (req, res) => {
  const rows = await newsletter.all();
  const cell = (v) => { const t = String(v ?? ''); return /^[=+\-@]/.test(t) ? `"'${t.replace(/"/g, '""')}"` : `"${t.replace(/"/g, '""')}"`; };
  const csv = ['email,source,subscribed_at', ...rows.map((r) => [r.email, r.source, new Date(r.created_at).toISOString()].map(cell).join(','))].join('\r\n');
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="zeekaboo-newsletter-subscribers.csv"');
  res.send('\ufeff' + csv);
};

exports.removeSubscriber = async (req, res) => {
  if (!await newsletter.remove(int(req.params.id))) throw new HttpError('Subscriber not found', 404);
  res.json({ ok: true });
};

// Contact page messages
exports.messages = async (req, res) => {
  res.json(await contact.list({ q: req.query.q, status: req.query.status, page: Math.max(1, int(req.query.page, 1)) }));
};

exports.messageStatus = async (req, res) => {
  if (!await contact.setStatus(int(req.params.id), req.body && req.body.status)) throw new HttpError('Message not found', 404);
  res.json({ ok: true });
};

exports.removeMessage = async (req, res) => {
  if (!await contact.remove(int(req.params.id))) throw new HttpError('Message not found', 404);
  res.json({ ok: true });
};

// Customer reviews shown on the home page
exports.reviews = async (req, res) => res.json(await reviews.all());
exports.addReview = async (req, res) => res.status(201).json(await reviews.create(req.body));
exports.saveReview = async (req, res) => {
  if (!await reviews.update(int(req.params.id), req.body)) throw new HttpError('Review not found', 404);
  res.json({ ok: true });
};
exports.removeReview = async (req, res) => {
  if (!await reviews.remove(int(req.params.id))) throw new HttpError('Review not found', 404);
  res.json({ ok: true });
};
