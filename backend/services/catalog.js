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

// Units sold of a product (orders that were not cancelled) – used for "Best selling" sort and the "Best sellers" filter
const SOLD = `(SELECT COALESCE(SUM(oi.qty), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.product_id = p.id AND o.status <> 'cancelled')`;
// "Trending": units sold in the last 30 days (real orders that were not cancelled)
const SOLD_30 = `(SELECT COALESCE(SUM(oi.qty), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.product_id = p.id AND o.status <> 'cancelled' AND o.created_at > NOW() - INTERVAL '30 days')`;
// "New arrivals": marked New in the admin panel, or added in the last 30 days
const IS_NEW = `(LOWER(p.badge) = 'new' OR p.created_at > NOW() - INTERVAL '30 days')`;
const SORTS = {
  featured: 'p.featured DESC, p.id DESC', new: 'p.created_at DESC, p.id DESC', low: 'p.price ASC, p.id DESC', high: 'p.price DESC, p.id DESC',
  name: 'p.name ASC', best: `${SOLD} DESC, p.featured DESC, p.id DESC`, trending: `${SOLD_30} DESC, p.id DESC`,
};
const list = (v, max, n = 20) => String(v || '').split(',').map((x) => str(x, max)).filter(Boolean).slice(0, n);

// Filters (all optional, combine with AND; values inside one filter combine with OR):
//   cat=slug[,slug]  age=0-2[,3-5]  min= max= (Rs)  stock=in|out  type=new,featured,sale,best,trending  q=search
//   sale=1 and featured=1 still work (older links)
async function listProducts(q = {}) {
  const where = ['p.active = TRUE'];
  const params = [];
  const add = (sql, v) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)); };
  const cats = list(q.cat, 80);
  if (cats.length) add('c.slug = ANY(?)', cats);
  const ages = list(q.age, 10).map((a) => a.replace(/[%_\\"]/g, ''));
  if (ages.length) {
    const parts = ages.map((a) => { params.push(`%"${a}"%`); return `p.ages LIKE $${params.length}`; });
    where.push(`(${parts.join(' OR ')})`);
  }
  const min = int(q.min, 0); const max = int(q.max, 0);
  if (min > 0) add('p.price >= ?', min);
  if (max > 0) add('p.price <= ?', max);
  if (q.stock === 'in') where.push('p.stock > 0');
  if (q.stock === 'out') where.push('p.stock <= 0');
  const types = new Set(list(q.type, 10));
  if (q.sale === '1' || q.sale === true) types.add('sale');
  if (q.featured === '1') types.add('featured');
  const TYPE_SQL = { new: IS_NEW, featured: 'p.featured = TRUE', sale: '(p.compare_at IS NOT NULL AND p.compare_at > p.price)', best: `${SOLD} > 0`, trending: `${SOLD_30} > 0` };
  const typeSql = [...types].map((t) => TYPE_SQL[t]).filter(Boolean);
  if (typeSql.length) where.push(`(${typeSql.join(' OR ')})`);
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

// Age groups that have at least one active product, per category (shown under each category in the header menu)
async function categoryAges() {
  const r = await query('SELECT category_id, ages FROM products WHERE active = TRUE AND category_id IS NOT NULL');
  const by = new Map();
  for (const row of r.rows) {
    if (!by.has(row.category_id)) by.set(row.category_id, new Set());
    json(row.ages, []).forEach((a) => by.get(row.category_id).add(a));
  }
  return by;
}

// True once at least one product has been sold (not cancelled) – "Best selling" is only offered when there is real sales data
async function hasSales() {
  const r = await query("SELECT 1 FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.status <> 'cancelled' AND oi.product_id IS NOT NULL LIMIT 1");
  return r.rows.length > 0;
}

// Number of products customers can see (home page numbers section)
async function countActive() {
  const r = await query('SELECT COUNT(*)::int AS n FROM products WHERE active = TRUE');
  return r.rows[0].n;
}

module.exports = { countActive, categoryAges, hasSales, listProducts, getProduct, listCategories, shape, withImages, PRODUCT_COLS };
