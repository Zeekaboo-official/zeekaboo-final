// Stock changes. Every change goes through adjust(), which
//  - never lets stock go below zero (prevents overselling), and
//  - writes a row to inventory_movements (the stock history shown in Admin → Inventory).
const { HttpError } = require('../utils/errors');

// change: +n adds stock, -n removes stock. client = transaction client.
async function adjust(client, productId, change, reason, { orderId = null, adminId = null, note = '', allowPartial = false } = {}) {
  const r = await client.query('SELECT id, name, stock FROM products WHERE id=$1 FOR UPDATE', [productId]);
  const p = r.rows[0];
  if (!p) return null; // product was deleted – nothing to adjust
  let delta = change;
  if (p.stock + delta < 0) {
    if (!allowPartial) throw new HttpError(p.stock > 0 ? `Only ${p.stock} left of "${p.name}". Please lower the quantity.` : `"${p.name}" is out of stock.`, 409);
    delta = -p.stock;
  }
  const after = p.stock + delta;
  await client.query('UPDATE products SET stock=$2, updated_at=NOW() WHERE id=$1', [productId, after]);
  await client.query('INSERT INTO inventory_movements(product_id, change_qty, stock_after, reason, note, order_id, admin_id) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [productId, delta, after, reason, String(note || '').slice(0, 255), orderId, adminId]);
  return { before: p.stock, after, change: delta };
}

// Sets stock to an exact number (from the product form or the stock box), logging the difference
async function setStock(client, productId, newStock, { adminId = null, note = '' } = {}) {
  const r = await client.query('SELECT stock FROM products WHERE id=$1 FOR UPDATE', [productId]);
  if (!r.rows[0]) throw new HttpError('Product not found', 404);
  const diff = Math.max(0, newStock) - r.rows[0].stock;
  if (diff === 0) return { after: r.rows[0].stock, change: 0 };
  return adjust(client, productId, diff, diff > 0 ? 'restock' : 'adjustment', { adminId, note: note || 'Stock count updated' });
}

module.exports = { adjust, setStock };
