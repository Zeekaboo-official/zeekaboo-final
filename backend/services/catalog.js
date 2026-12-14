// Reading products and categories for the shop.
const { query, json } = require('../db');
const { str, int } = require('../utils/helpers');

const PRODUCT_COLS = `p.id, p.slug, p.name, p.description, p.ages, p.price, p.compare_at, p.stock, p.sku, p.badge,
  p.featured, p.active, p.art, p.color, p.created_at, p.category_id, c.slug AS category_slug, c.name AS category_name`;

// Adds each product's photos (in display order)
async function withImages(rows) {
  if (!rows.length) return rows;
  const r = await query('SELECT id, product_id, small, large FROM product_images WHERE product_id = ANY($1) ORDER BY position, id', [rows.map((p) => p.id)]);
  const by = new Map();
  for (const i of r.rows) { if (!by.has(i.product_id)) by.set(i.product_id, []); by.get(i.product_id).push({ id: i.id, small: i.small, large: i.large }); }
  rows.forEach((p) => { p.images = by.get(p.id) || []; });
  return rows;
}

function shape(p) {
  return {
    id: p.id, slug: p.slug, name: p.name, description: p.description, ages: json(p.ages, []),
    price: p.price, compare_at: p.compare_at, stock: p.stock, badge: p.badge, featured: p.featured,
    art: p.art, color: p.color, images: p.images || [], created_at: p.created_at,
    category: p.category_slug ? { slug: p.category_slug, name: p.category_name } : null,
  };
}

const SORTS = { featured: 'p.featured DESC, p.id DESC', new: 'p.created_at DESC, p.id DESC', low: 'p.price ASC, p.id DESC', high: 'p.price DESC, p.id DESC', name: 'p.name ASC' };

async function listProducts(q = {}) {
  const where = ['p.active = TRUE'];
  const params = [];
  const add = (sql, v) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)); };
  if (q.cat) add('c.slug = ?', str(q.cat, 80));
  if (q.age) add('p.ages LIKE ?', `%"${str(q.age, 10).replace(/[%_\\"]/g, '')}"%`);
  if (q.sale === '1' || q.sale === true) where.push('p.compare_at IS NOT NULL AND p.compare_at > p.price');
  if (q.featured === '1') where.push('p.featured = TRUE');
  if (q.ids) {
    const ids = String(q.ids).split(',').map((x) => int(x)).filter((x) => x > 0).slice(0, 60);
    if (ids.length) add('p.id = ANY(?)', ids); else where.push('1 = 0');
  }
  if (q.q) {
    params.push(`%${str(q.q, 80).replace(/[%_\\]/g, (m) => '\\' + m)}%`);
    const n = params.length;
    where.push(`(p.name ILIKE $${n} OR p.description ILIKE $${n} OR c.name ILIKE $${n} OR p.sku ILIKE $${n})`);
  }
  if (q.exclude) add('p.id <> ?', int(q.exclude));
  const order = SORTS[q.sort] || SORTS.featured;
  const limit = Math.min(60, Math.max(1, int(q.limit, 24)));
  const page = Math.max(1, Math.min(500, int(q.page, 1)));
  const base = `FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE ${where.join(' AND ')}`;
  const [rows, count] = await Promise.all([
    query(`SELECT ${PRODUCT_COLS} ${base} ORDER BY ${order} LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
    query(`SELECT COUNT(*) AS n ${base}`, params),
  ]);
  return { items: (await withImages(rows.rows)).map(shape), total: count.rows[0].n, page, limit };
}

async function getProduct(slug) {
  const r = await query(`SELECT ${PRODUCT_COLS} FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.slug = $1 AND p.active = TRUE`, [str(slug, 160)]);
  return r.rows[0] ? shape((await withImages(r.rows))[0]) : null;
}

async function listCategories({ all = false } = {}) {
  const r = await query(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id ${all ? '' : 'AND p.active = TRUE'}) AS product_count
    FROM categories c ${all ? '' : 'WHERE c.active = TRUE'} ORDER BY c.position, c.id`);
  return r.rows.map((c) => ({ ...c, extra_art: json(c.extra_art, []) }));
}

module.exports = { listProducts, getProduct, listCategories, shape, withImages, PRODUCT_COLS };
