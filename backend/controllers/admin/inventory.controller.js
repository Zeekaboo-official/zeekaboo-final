// Admin: inventory – stock levels, stock adjustments and stock history.
const { query, tx } = require('../../db');
const { getSettings } = require('../../services/settings');
const inventory = require('../../services/inventory');
const { str, int } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

const REASONS = { restock: 'Stock received', adjustment: 'Correction', damaged: 'Damaged / lost', return: 'Customer return' };

exports.list = async (req, res) => {
  const s = await getSettings();
  const params = []; const where = [];
  if (req.query.q) { params.push(`%${str(req.query.q, 80).replace(/[%_\\]/g, (m) => '\\' + m)}%`); where.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length})`); }
  if (req.query.stock === 'low') { params.push(s.lowStockAlert); where.push(`p.stock <= $${params.length} AND p.stock > 0`); }
  if (req.query.stock === 'out') where.push('p.stock = 0');
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, int(req.query.page, 1)); const limit = 50;
  const [rows, count, sums] = await Promise.all([
    query(`SELECT p.id, p.name, p.sku, p.stock, p.price, p.active,
        (SELECT COALESCE(SUM(i.qty),0) FROM order_items i JOIN orders o ON o.id=i.order_id WHERE i.product_id=p.id AND o.status NOT IN ('cancelled','delivered')) AS reserved
      FROM products p ${w} ORDER BY p.stock ASC, p.name LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
    query(`SELECT COUNT(*) AS n FROM products p ${w}`, params),
    query('SELECT COALESCE(SUM(stock),0) AS units, COALESCE(SUM(stock::bigint*price),0) AS value, COUNT(*) FILTER (WHERE stock=0) AS out_of_stock, COUNT(*) FILTER (WHERE stock>0 AND stock<=$1) AS low FROM products', [s.lowStockAlert]),
  ]);
  res.json({ items: rows.rows, total: count.rows[0].n, page, limit, lowStockAlert: s.lowStockAlert, summary: sums.rows[0] });
};

exports.movements = async (req, res) => {
  const params = []; const where = [];
  if (req.query.product) { params.push(int(req.query.product)); where.push(`m.product_id=$${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const r = await query(`SELECT m.id, m.product_id, p.name AS product, m.change_qty, m.stock_after, m.reason, m.note, m.created_at,
      o.id AS order_id, o.number AS order_number, a.name AS admin
    FROM inventory_movements m JOIN products p ON p.id=m.product_id LEFT JOIN orders o ON o.id=m.order_id LEFT JOIN admins a ON a.id=m.admin_id
    ${w} ORDER BY m.id DESC LIMIT 200`, params);
  res.json({ items: r.rows });
};

// Add or remove stock: { change: +5 / -2, reason, note }
exports.adjust = async (req, res) => {
  const id = int(req.params.id);
  const change = int(req.body.change, 0);
  if (!change || Math.abs(change) > 100000) throw new HttpError('Enter how many units to add (e.g. 5) or remove (e.g. -2).');
  const reason = Object.keys(REASONS).includes(req.body.reason) ? req.body.reason : (change > 0 ? 'restock' : 'adjustment');
  const note = str(req.body.note, 200) || REASONS[reason];
  const result = await tx(async (c) => {
    if (!(await c.query('SELECT 1 FROM products WHERE id=$1', [id])).rows.length) throw new HttpError('Product not found', 404);
    const r = await inventory.adjust(c, id, change, reason, { adminId: req.admin.id, note });
    return r;
  }).catch((e) => { if (e.status === 409) throw new HttpError('You cannot remove more units than are in stock.'); throw e; });
  res.json({ ok: true, stock: result.after });
};
