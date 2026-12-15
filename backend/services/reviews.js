// Customer reviews for the home page. Added by the shop owner in Admin → Customers → Reviews (only real reviews that
// customers sent). Table: database/migrations/005_reviews.sql. Until that file is run the section simply stays hidden.
const { query } = require('../db');
const { str, int } = require('../utils/helpers');
const { HttpError } = require('../utils/errors');

const notSetUp = (e) => e && (e.code === '42P01' || e.pgCode === '42P01');

async function published() {
  try {
    return (await query('SELECT id, name, place, text, rating FROM reviews WHERE published = TRUE ORDER BY position, id DESC LIMIT 12')).rows;
  } catch (e) { if (notSetUp(e)) return []; throw e; }
}

async function all() {
  try { return { items: (await query('SELECT * FROM reviews ORDER BY position, id DESC')).rows, ready: true }; } catch (e) { if (notSetUp(e)) return { items: [], ready: false }; throw e; }
}

function clean(b = {}) {
  const r = { name: str(b.name, 80), place: str(b.place, 80), text: String(b.text || '').trim().slice(0, 600), source: str(b.source, 80), published: b.published !== false, position: int(b.position, 0) };
  const rating = b.rating === '' || b.rating === null || b.rating === undefined ? null : int(b.rating, 0);
  if (rating !== null && (rating < 1 || rating > 5)) throw new HttpError('Rating must be 1 to 5 stars, or empty.');
  r.rating = rating;
  if (r.name.length < 2) throw new HttpError('Enter the customer’s name.');
  if (r.text.length < 5) throw new HttpError('Enter the review text.');
  return r;
}

async function create(b) {
  const r = clean(b);
  return (await query('INSERT INTO reviews(name, place, text, rating, source, published, position) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id', [r.name, r.place, r.text, r.rating, r.source, r.published, r.position])).rows[0];
}
async function update(id, b) {
  const r = clean(b);
  const x = await query('UPDATE reviews SET name=$1, place=$2, text=$3, rating=$4, source=$5, published=$6, position=$7 WHERE id=$8', [r.name, r.place, r.text, r.rating, r.source, r.published, r.position, id]);
  return x.rowCount > 0;
}
async function remove(id) { return (await query('DELETE FROM reviews WHERE id=$1', [id])).rowCount > 0; }

module.exports = { published, all, create, update, remove };
