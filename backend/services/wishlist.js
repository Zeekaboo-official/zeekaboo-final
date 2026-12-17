// Wish lists of logged-in customers (table wishlist_items, database/migrations/009_catalog_v6.sql).
// Visitors without an account keep their wish list in the browser; when they log in, the browser sends it here once
// (merge) and from then on it is kept with the account, on every device.
const { query } = require('../db');
const { int } = require('../utils/helpers');
const { HttpError } = require('../utils/errors');

const MAX = 200;
const notSetUp = (e) => e && (e.code === '42P01' || e.pgCode === '42P01');
const unavailable = () => new HttpError('Saving wish lists to your account is not available yet. Your list is kept on this device.', 503);

async function ids(customerId) {
  try {
    return (await query('SELECT w.product_id FROM wishlist_items w JOIN products p ON p.id = w.product_id AND p.active = TRUE WHERE w.customer_id = $1 ORDER BY w.created_at DESC', [customerId])).rows.map((r) => r.product_id);
  } catch (e) { if (notSetUp(e)) throw unavailable(); throw e; }
}

// Adds products (only real, visible ones; ignores ones already on the list). Returns the full list.
async function add(customerId, productIds) {
  const list = [...new Set((Array.isArray(productIds) ? productIds : [productIds]).map((x) => int(x)).filter((x) => x > 0))].slice(0, MAX);
  try {
    if (list.length) {
      const have = (await query('SELECT COUNT(*)::int AS n FROM wishlist_items WHERE customer_id = $1', [customerId])).rows[0].n;
      if (have >= MAX) throw new HttpError(`A wish list can hold up to ${MAX} toys.`);
      await query(`INSERT INTO wishlist_items(customer_id, product_id)
        SELECT $1, p.id FROM products p WHERE p.id = ANY($2) AND p.active = TRUE
        ON CONFLICT (customer_id, product_id) DO NOTHING`, [customerId, list.slice(0, MAX - have)]);
    }
    return ids(customerId);
  } catch (e) { if (notSetUp(e)) throw unavailable(); throw e; }
}

async function remove(customerId, productId) {
  try {
    await query('DELETE FROM wishlist_items WHERE customer_id = $1 AND product_id = $2', [customerId, int(productId)]);
    return ids(customerId);
  } catch (e) { if (notSetUp(e)) throw unavailable(); throw e; }
}

module.exports = { ids, add, remove };
