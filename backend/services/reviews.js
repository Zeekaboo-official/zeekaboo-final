// Customer reviews for the home page. Added by the shop owner in Admin → Customers → Reviews (only real reviews that
// customers sent). Table: database/migrations/005_reviews.sql. Until that file is run the section simply stays hidden.
const { query } = require('../db');
const { str, int } = require('../utils/helpers');
const { HttpError } = require('../utils/errors');

const notSetUp = (e) => e && (e.code === '42P01' || e.pgCode === '42P01');
// 42703 = column missing: database/migrations/007_review_details.sql not run yet → the older, simpler reviews are used
const noDetails = (e) => e && (e.code === '42703' || e.pgCode === '42703');

// Reviews on the home page. "verified" is worked out every time from the shop's own orders: true only when the
// order number the owner entered belongs to a real order that was not cancelled.
async function published() {
  try {
    return (await query(`SELECT r.id, r.name, r.place, r.text, r.rating, r.title, to_char(r.review_date, 'YYYY-MM-DD') AS review_date,
        p.name AS product_name, p.slug AS product_slug,
        (SELECT i.small FROM product_images i WHERE i.product_id = p.id ORDER BY i.position, i.id LIMIT 1) AS product_image,
        (r.order_number <> '' AND EXISTS (SELECT 1 FROM orders o WHERE o.number = r.order_number AND o.status <> 'cancelled')) AS verified
      FROM reviews r LEFT JOIN products p ON p.id = r.product_id AND p.active = TRUE
      WHERE r.published = TRUE ORDER BY r.position, r.id DESC LIMIT 12`)).rows;
  } catch (e) {
    if (notSetUp(e)) return [];
    if (noDetails(e)) return (await query('SELECT id, name, place, text, rating FROM reviews WHERE published = TRUE ORDER BY position, id DESC LIMIT 12')).rows;
    throw e;
  }
}

// Average stars – only from real ratings of published reviews; shown on the site only when 3 or more reviews have stars
async function summary() {
  try {
    const r = (await query('SELECT COUNT(rating)::int AS n, ROUND(AVG(rating)::numeric, 1)::float AS avg FROM reviews WHERE published = TRUE AND rating IS NOT NULL')).rows[0];
    return r.n >= 3 ? { count: r.n, average: r.avg } : null;
  } catch (e) { if (notSetUp(e)) return null; throw e; }
}

async function all() {
  try {
    const items = (await query(`SELECT r.*, to_char(r.review_date, 'YYYY-MM-DD') AS review_day, p.sku AS product_sku, p.slug AS product_slug, p.name AS product_name,
        (r.order_number <> '' AND EXISTS (SELECT 1 FROM orders o WHERE o.number = r.order_number AND o.status <> 'cancelled')) AS verified
      FROM reviews r LEFT JOIN products p ON p.id = r.product_id ORDER BY r.position, r.id DESC`)).rows;
    return { items, ready: true, details: true };
  } catch (e) {
    if (notSetUp(e)) return { items: [], ready: false };
    if (noDetails(e)) return { items: (await query('SELECT * FROM reviews ORDER BY position, id DESC')).rows, ready: true, details: false };
    throw e;
  }
}

async function clean(b = {}) {
  const r = { name: str(b.name, 80), place: str(b.place, 80), text: String(b.text || '').trim().slice(0, 600), source: str(b.source, 80), published: b.published !== false, position: int(b.position, 0) };
  const rating = b.rating === '' || b.rating === null || b.rating === undefined ? null : int(b.rating, 0);
  if (rating !== null && (rating < 1 || rating > 5)) throw new HttpError('Rating must be 1 to 5 stars, or empty.');
  r.rating = rating;
  if (r.name.length < 2) throw new HttpError('Enter the customer’s name.');
  if (r.text.length < 5) throw new HttpError('Enter the review text.');
  r.title = str(b.title, 100);
  r.order_number = str(b.order_number, 40).toUpperCase();
  r.review_date = /^\d{4}-\d{2}-\d{2}$/.test(String(b.review_date || '')) ? b.review_date : null;
  if (r.review_date && new Date(r.review_date) > new Date(Date.now() + 86400000)) throw new HttpError('The review date cannot be in the future.');
  // product: SKU or the product's web name (from its link /p/<web-name>)
  const key = str(b.product, 120).replace(/^.*\/(?:p|product)\//, '').trim();
  r.product_id = null;
  if (key) {
    const p = await query('SELECT id FROM products WHERE LOWER(sku) = LOWER($1) OR slug = $1 LIMIT 1', [key]);
    if (!p.rows[0]) throw new HttpError(`No product found with SKU or web name "${key}".`);
    r.product_id = p.rows[0].id;
  }
  return r;
}

const DETAIL_COLS = ['title', 'product_id', 'order_number', 'review_date'];
async function create(b) {
  const r = await clean(b);
  try {
    return (await query('INSERT INTO reviews(name, place, text, rating, source, published, position, title, product_id, order_number, review_date) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id', [r.name, r.place, r.text, r.rating, r.source, r.published, r.position, ...DETAIL_COLS.map((k) => r[k])])).rows[0];
  } catch (e) {
    if (!noDetails(e)) throw e;
    return (await query('INSERT INTO reviews(name, place, text, rating, source, published, position) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id', [r.name, r.place, r.text, r.rating, r.source, r.published, r.position])).rows[0];
  }
}
async function update(id, b) {
  const r = await clean(b);
  try {
    return (await query('UPDATE reviews SET name=$1, place=$2, text=$3, rating=$4, source=$5, published=$6, position=$7, title=$8, product_id=$9, order_number=$10, review_date=$11 WHERE id=$12', [r.name, r.place, r.text, r.rating, r.source, r.published, r.position, ...DETAIL_COLS.map((k) => r[k]), id])).rowCount > 0;
  } catch (e) {
    if (!noDetails(e)) throw e;
    return (await query('UPDATE reviews SET name=$1, place=$2, text=$3, rating=$4, source=$5, published=$6, position=$7 WHERE id=$8', [r.name, r.place, r.text, r.rating, r.source, r.published, r.position, id])).rowCount > 0;
  }
}
async function remove(id) { return (await query('DELETE FROM reviews WHERE id=$1', [id])).rowCount > 0; }

// Published reviews of one product (product page → Reviews tab), newest first, with the star summary
async function forProduct(productId) {
  try {
    const items = (await query(`SELECT r.id, r.name, r.place, r.text, r.rating, r.title, to_char(r.review_date, 'YYYY-MM-DD') AS review_date,
        to_char(r.created_at, 'YYYY-MM-DD') AS created,
        (r.order_number <> '' AND EXISTS (SELECT 1 FROM orders o WHERE o.number = r.order_number AND o.status <> 'cancelled')) AS verified
      FROM reviews r WHERE r.published = TRUE AND r.product_id = $1 ORDER BY COALESCE(r.review_date, r.created_at::date) DESC, r.id DESC LIMIT 50`, [productId])).rows;
    const rated = items.filter((r) => r.rating);
    const counts = [5, 4, 3, 2, 1].map((n) => rated.filter((r) => r.rating === n).length);
    const average = rated.length ? Math.round((rated.reduce((a, r) => a + r.rating, 0) / rated.length) * 10) / 10 : null;
    return { items, summary: rated.length ? { average, count: rated.length, counts } : null };
  } catch (e) {
    if (notSetUp(e) || noDetails(e)) return { items: [], summary: null };
    throw e;
  }
}

// From the website's feedback form or a product page's review form: never published automatically.
// product: the product's web name (only from the product page; checked to be a real, visible product)
async function submit(b) {
  try {
    let product = '';
    if (b.product) {
      const p = await query('SELECT slug FROM products WHERE slug = $1 AND active = TRUE', [str(b.product, 160)]);
      if (!p.rows[0]) throw new HttpError('This product could not be found.');
      product = p.rows[0].slug;
    }
    return await create({ name: b.name, place: b.place, text: b.text, rating: b.rating, title: b.title, order_number: b.order_number, product, source: product ? 'Website product review' : 'Website feedback form', published: false, position: 0 });
  } catch (e) {
    if (notSetUp(e)) throw new HttpError('Sorry, reviews cannot be sent right now. Please contact us instead.', 503);
    throw e;
  }
}

module.exports = { published, summary, all, create, update, remove, submit, forProduct };
