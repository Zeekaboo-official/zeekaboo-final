// Reading products, categories and brands for the shop.
//
// Version 6 fields (brands, subcategory, key features, specifications, tags, SEO texts, photo alt text and credits,
// wish lists) come from database/migrations/009_catalog_v6.sql. On Cloudflare that file is run by hand in Neon, so
// until it is, every query here falls back to the older columns and the new parts simply stay empty: the shop never
// breaks because a migration has not been run yet. Star ratings need reviews.product_id (migration 007).
const { query, json } = require('../db');
const { str, int, slugify } = require('../utils/helpers');

// ---------- Which optional tables / columns exist (checked once a minute until they do) ----------
const schema = { v6: false, ratings: false, at: 0 };
async function features() {
  if (schema.v6 && schema.ratings) return schema;
  if (Date.now() - schema.at < 60000) return schema;
  const r = await query(`SELECT table_name, column_name FROM information_schema.columns
    WHERE table_schema = current_schema() AND ((table_name = 'products' AND column_name = 'brand_id') OR (table_name = 'reviews' AND column_name = 'product_id'))`);
  schema.v6 = r.rows.some((x) => x.table_name === 'products');
  schema.ratings = r.rows.some((x) => x.table_name === 'reviews');
  schema.at = Date.now();
  return schema;
}
// for tests and after "npm run migrate" in the same process
features.reset = () => { schema.v6 = false; schema.ratings = false; schema.at = 0; };

const BASE_COLS = `p.id, p.slug, p.name, p.description, p.ages, p.price, p.compare_at, p.stock, p.sku, p.badge,
  p.featured, p.active, p.art, p.color, p.created_at, p.category_id, c.slug AS category_slug, c.name AS category_name`;
const V6_COLS = `, p.brand_id, p.subcategory, p.features, p.specs, p.tags, p.seo_title, p.seo_description, b.slug AS brand_slug, b.name AS brand_name`;
const RATING_COLS = `, (SELECT COUNT(r.rating)::int FROM reviews r WHERE r.product_id = p.id AND r.published = TRUE AND r.rating IS NOT NULL) AS rating_count,
  (SELECT ROUND(AVG(r.rating)::numeric, 1)::float FROM reviews r WHERE r.product_id = p.id AND r.published = TRUE AND r.rating IS NOT NULL) AS rating_avg`;
// kept for older callers (admin) that only need the original columns
const PRODUCT_COLS = BASE_COLS;

async function cols() {
  const f = await features();
  return {
    select: BASE_COLS + (f.v6 ? V6_COLS : '') + (f.ratings ? RATING_COLS : ''),
    from: `FROM products p LEFT JOIN categories c ON c.id = p.category_id${f.v6 ? ' LEFT JOIN brands b ON b.id = p.brand_id AND b.active = TRUE' : ''}`,
    f,
  };
}

// Adds each product's photos (in display order)
async function withImages(rows) {
  if (!rows.length) return rows;
  const f = await features();
  const r = await query(`SELECT id, product_id, small, large${f.v6 ? ', alt, credit' : ''} FROM product_images WHERE product_id = ANY($1) ORDER BY position, id`, [rows.map((p) => p.id)]);
  const by = new Map();
  for (const i of r.rows) {
    if (!by.has(i.product_id)) by.set(i.product_id, []);
    by.get(i.product_id).push({ id: i.id, small: i.small, large: i.large, alt: i.alt || '', credit: i.credit || '' });
  }
  rows.forEach((p) => { p.images = by.get(p.id) || []; });
  return rows;
}

const subSlug = (s) => slugify(s);

// The public shape of a product. detail = true adds what only the product page needs.
function shape(p, detail = false) {
  const out = {
    id: p.id, slug: p.slug, name: p.name, description: p.description, ages: json(p.ages, []),
    price: p.price, compare_at: p.compare_at, stock: p.stock, badge: p.badge, featured: p.featured,
    art: p.art, color: p.color, images: p.images || [], created_at: p.created_at,
    category: p.category_slug ? { slug: p.category_slug, name: p.category_name } : null,
    brand: p.brand_slug ? { slug: p.brand_slug, name: p.brand_name } : null,
    subcategory: p.subcategory ? { slug: subSlug(p.subcategory), name: p.subcategory } : null,
    rating: p.rating_count > 0 ? { average: p.rating_avg, count: p.rating_count } : null,
  };
  if (detail) {
    out.sku = p.sku || '';
    out.features = json(p.features, []).filter((x) => typeof x === 'string' && x.trim());
    out.specs = json(p.specs, []).filter((x) => Array.isArray(x) && x.length === 2 && x[0] && x[1]);
    out.seo = { title: p.seo_title || '', description: p.seo_description || '' };
  }
  return out;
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
const like = (s) => `%${str(s, 80).replace(/[%_\\]/g, (m) => '\\' + m)}%`;
// subcategory name → the same slug as slugify() (lower case, runs of other characters → "-")
const SUB_SLUG_SQL = "trim(both '-' from regexp_replace(lower(p.subcategory), '[^a-z0-9]+', '-', 'g'))";

// Filters (all optional, combine with AND; values inside one filter combine with OR):
//   cat=slug[,slug]  sub=subcategory-slug[,…]  brand=slug[,slug]  age=0-2[,3-5]  min= max= (Rs)  stock=in|out
//   type=new,featured,sale,best,trending  q=search  ids=1,2,3  exclude=id
//   sale=1 and featured=1 still work (older links)
// skip: filter names to leave out (used for the filter counts)
function buildWhere(q, f, skip = []) {
  const where = ['p.active = TRUE'];
  const params = [];
  const add = (sql, v) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)); };
  const cats = list(q.cat, 80);
  if (cats.length && !skip.includes('cat')) add('c.slug = ANY(?)', cats);
  if (f.v6) {
    const subs = list(q.sub, 80).map(subSlug);
    if (subs.length && !skip.includes('sub')) add(`${SUB_SLUG_SQL} = ANY(?)`, subs);
    const brands = list(q.brand, 100);
    if (brands.length && !skip.includes('brand')) add('b.slug = ANY(?)', brands);
  }
  const ages = list(q.age, 10).map((a) => a.replace(/[%_\\"]/g, ''));
  if (ages.length && !skip.includes('age')) {
    const parts = ages.map((a) => { params.push(`%"${a}"%`); return `p.ages LIKE $${params.length}`; });
    where.push(`(${parts.join(' OR ')})`);
  }
  const min = int(q.min, 0); const max = int(q.max, 0);
  if (min > 0 && !skip.includes('price')) add('p.price >= ?', min);
  if (max > 0 && !skip.includes('price')) add('p.price <= ?', max);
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
  let searchParam = 0;
  if (q.q) {
    params.push(like(q.q));
    searchParam = params.length;
    const n = searchParam;
    const extra = f.v6 ? ` OR p.tags ILIKE $${n} OR p.subcategory ILIKE $${n} OR b.name ILIKE $${n}` : '';
    where.push(`(p.name ILIKE $${n} OR p.description ILIKE $${n} OR c.name ILIKE $${n} OR p.sku ILIKE $${n}${extra})`);
  }
  if (q.exclude) add('p.id <> ?', int(q.exclude));
  return { where: where.join(' AND '), params, searchParam };
}

async function listProducts(q = {}) {
  const { select, from, f } = await cols();
  const { where, params, searchParam } = buildWhere(q, f);
  // a search without a chosen sort shows name matches first
  let order = SORTS[q.sort] || SORTS.featured;
  if (searchParam && !SORTS[q.sort]) order = `(p.name ILIKE $${searchParam}) DESC, ${order}`;
  const limit = Math.min(60, Math.max(1, int(q.limit, 24)));
  const page = Math.max(1, Math.min(500, int(q.page, 1)));
  const base = `${from} WHERE ${where}`;
  const [rows, count] = await Promise.all([
    query(`SELECT ${select} ${base} ORDER BY ${order} LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
    query(`SELECT COUNT(*) AS n ${base}`, params),
  ]);
  return { items: (await withImages(rows.rows)).map((p) => shape(p)), total: count.rows[0].n, page, limit };
}

// Filter choices with the number of toys for each, for the current search / category (each list ignores its own
// filter, so a customer can tick more than one brand). Empty lists before migration 009.
async function facets(q = {}) {
  const { from, f } = await cols();
  if (!f.v6) return { brands: [], subcategories: [] };
  const b = buildWhere(q, f, ['brand']);
  const s = buildWhere(q, f, ['sub']);
  const [brands, subs] = await Promise.all([
    query(`SELECT b.slug, b.name, COUNT(*)::int AS count ${from} WHERE ${b.where} AND b.id IS NOT NULL GROUP BY b.slug, b.name ORDER BY b.name`, b.params),
    query(`SELECT MIN(p.subcategory) AS name, ${SUB_SLUG_SQL} AS slug, COUNT(*)::int AS count ${from} WHERE ${s.where} AND p.subcategory <> '' GROUP BY 2 ORDER BY 1`, s.params),
  ]);
  return { brands: brands.rows, subcategories: subs.rows };
}

async function getProduct(slug, { includeHidden = false } = {}) {
  const { select, from } = await cols();
  const r = await query(`SELECT ${select} ${from} WHERE p.slug = $1${includeHidden ? '' : ' AND p.active = TRUE'}`, [str(slug, 160)]);
  return r.rows[0] ? shape((await withImages(r.rows))[0], true) : null;
}

// "You may also like": same subcategory first, then the same category, then the shop's top picks (in stock first)
async function related(p, n = 8) {
  const out = []; const seen = new Set([p.id]);
  const push = (items) => { for (const x of items) { if (out.length >= n) break; if (!seen.has(x.id)) { seen.add(x.id); out.push(x); } } };
  if (p.subcategory && p.category) push((await listProducts({ cat: p.category.slug, sub: p.subcategory.slug, exclude: p.id, limit: n })).items);
  if (out.length < n && p.category) push((await listProducts({ cat: p.category.slug, exclude: p.id, stock: 'in', limit: n * 2 })).items);
  if (out.length < n) push((await listProducts({ exclude: p.id, sort: 'featured', stock: 'in', limit: n * 2 })).items);
  return out;
}

// "Frequently bought together": only from real orders (not cancelled) that had this toy and others. Empty until such
// orders exist, so the section is never made up.
async function boughtTogether(productId, n = 3) {
  const r = await query(`SELECT oi2.product_id AS id, COUNT(DISTINCT oi2.order_id)::int AS orders
    FROM order_items oi1
    JOIN order_items oi2 ON oi2.order_id = oi1.order_id AND oi2.product_id IS NOT NULL AND oi2.product_id <> oi1.product_id
    JOIN orders o ON o.id = oi1.order_id AND o.status <> 'cancelled'
    WHERE oi1.product_id = $1 GROUP BY oi2.product_id ORDER BY orders DESC, oi2.product_id LIMIT 12`, [productId]);
  if (!r.rows.length) return [];
  const items = (await listProducts({ ids: r.rows.map((x) => x.id).join(','), stock: 'in', limit: 12 })).items;
  const order = new Map(r.rows.map((x, i) => [x.id, i]));
  return items.sort((a, b) => order.get(a.id) - order.get(b.id)).slice(0, n);
}

// Search suggestions while typing in the header search box
async function suggest(text) {
  const t = str(text, 80);
  if (t.length < 2) return { products: [], categories: [], brands: [] };
  const { f } = await cols();
  const [products, categories, brands] = await Promise.all([
    listProducts({ q: t, limit: 6 }),
    query('SELECT slug, name FROM categories WHERE active = TRUE AND name ILIKE $1 ORDER BY position LIMIT 3', [like(t)]),
    f.v6 ? query('SELECT slug, name FROM brands WHERE active = TRUE AND name ILIKE $1 ORDER BY name LIMIT 3', [like(t)]) : Promise.resolve({ rows: [] }),
  ]);
  return {
    products: products.items.map((p) => ({ slug: p.slug, name: p.name, price: p.price, compare_at: p.compare_at, image: p.images[0] ? p.images[0].small : '', art: p.art, color: p.color, category: p.category ? p.category.name : '' })),
    total: products.total, categories: categories.rows, brands: brands.rows,
  };
}

async function listCategories({ all = false } = {}) {
  const r = await query(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id ${all ? '' : 'AND p.active = TRUE'}) AS product_count
    FROM categories c ${all ? '' : 'WHERE c.active = TRUE'} ORDER BY c.position, c.id`);
  return r.rows.map((c) => ({ ...c, extra_art: json(c.extra_art, []) }));
}

// Subcategories with toys, per category id (header mega menu and category pages)
async function categorySubs() {
  const f = await features();
  const by = new Map();
  if (!f.v6) return by;
  const r = await query(`SELECT p.category_id, MIN(p.subcategory) AS name, ${SUB_SLUG_SQL} AS slug, COUNT(*)::int AS count
    FROM products p WHERE p.active = TRUE AND p.category_id IS NOT NULL AND p.subcategory <> '' GROUP BY p.category_id, 3 ORDER BY 2`);
  for (const row of r.rows) {
    if (!by.has(row.category_id)) by.set(row.category_id, []);
    by.get(row.category_id).push({ slug: row.slug, name: row.name, count: row.count });
  }
  return by;
}

// Brands customers can see (with how many visible toys each has)
async function listBrands({ all = false } = {}) {
  const f = await features();
  if (!f.v6) return [];
  const r = await query(`SELECT b.id, b.slug, b.name, b.description, b.logo, b.featured, b.position, b.active,
      (SELECT COUNT(*)::int FROM products p WHERE p.brand_id = b.id ${all ? '' : 'AND p.active = TRUE'}) AS product_count
    FROM brands b ${all ? '' : 'WHERE b.active = TRUE'} ORDER BY b.position, b.name`);
  return r.rows;
}
async function getBrand(slug) {
  const f = await features();
  if (!f.v6) return null;
  const r = await query(`SELECT b.slug, b.name, b.description, b.logo, (SELECT COUNT(*)::int FROM products p WHERE p.brand_id = b.id AND p.active = TRUE) AS product_count
    FROM brands b WHERE b.slug = $1 AND b.active = TRUE`, [str(slug, 100)]);
  return r.rows[0] || null;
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

module.exports = {
  countActive, categoryAges, categorySubs, hasSales, listProducts, facets, getProduct, related, boughtTogether, suggest,
  listCategories, listBrands, getBrand, shape, withImages, features, cols, PRODUCT_COLS,
};
