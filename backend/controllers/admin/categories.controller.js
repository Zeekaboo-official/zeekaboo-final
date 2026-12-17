// Admin: categories (with optional photo).
const { query } = require('../../db');
const { json } = require('../../db');
const storage = require('../../services/storage');
const { slugify, str, int } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

const ARTS = ['bear', 'bunny', 'rattle', 'blocks', 'car', 'robot', 'pot', 'kit', 'puzzle', 'dice', 'duck', 'train', 'scooter', 'ball', 'gift', 'crayons', 'drum', 'guitar', 'piano', 'dino', 'doll', 'kite', 'plane', 'flask', 'palette', 'house', 'cube', 'star', 'xylo', 'dog', 'mic'];
const COLORS = ['pink', 'gold', 'teal', 'sky', 'mint', 'lav'];

exports.list = async (req, res) => {
  const r = await query('SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id=c.id) AS product_count FROM categories c ORDER BY position, id');
  res.json({ items: r.rows.map((c) => ({ ...c, extra_art: json(c.extra_art, []) })) });
};

function input(b) {
  const name = str(b.name, 80);
  if (name.length < 2) throw new HttpError('Category name is required.');
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const extra = Array.isArray(b.extra_art) ? b.extra_art.slice(0, 2).map((x) => [pick(x && x[0], ARTS, 'ball'), pick(x && x[1], COLORS, 'teal')]) : [];
  return { name, slug: slugify(b.slug || name), description: str(b.description, 300), art: pick(b.art, ARTS, 'blocks'), color: pick(b.color, COLORS, 'pink'), extra, position: int(b.position, 0), active: b.active === undefined ? true : Boolean(b.active) };
}

exports.create = async (req, res) => {
  const c = input(req.body);
  try {
    const r = await query('INSERT INTO categories(name, slug, description, art, color, extra_art, position, active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',
      [c.name, c.slug, c.description, c.art, c.color, JSON.stringify(c.extra), c.position, c.active]);
    res.status(201).json({ id: r.insertId });
  } catch (e) { if (e.code === 'ER_DUP_ENTRY') throw new HttpError('A category with this link name already exists.'); throw e; }
};

exports.update = async (req, res) => {
  const c = input(req.body);
  let r;
  try {
    r = await query('UPDATE categories SET name=$2, slug=$3, description=$4, art=$5, color=$6, extra_art=$7, position=$8, active=$9, updated_at=NOW() WHERE id=$1',
      [int(req.params.id), c.name, c.slug, c.description, c.art, c.color, JSON.stringify(c.extra), c.position, c.active]);
  } catch (e) { if (e.code === 'ER_DUP_ENTRY') throw new HttpError('A category with this link name already exists.'); throw e; }
  if (!r.rowCount) throw new HttpError('Category not found', 404);
  res.json({ ok: true });
};

exports.remove = async (req, res) => {
  const c = (await query('SELECT image_key FROM categories WHERE id=$1', [int(req.params.id)])).rows[0];
  if (!c) throw new HttpError('Category not found', 404);
  await query('DELETE FROM categories WHERE id=$1', [int(req.params.id)]);
  storage.deleteImage(c.image_key).catch(() => {});
  res.json({ ok: true });
};

exports.setImage = async (req, res) => {
  const id = int(req.params.id);
  const c = (await query('SELECT image_key FROM categories WHERE id=$1', [id])).rows[0];
  if (!c) throw new HttpError('Category not found', 404);
  if (!req.file) throw new HttpError('Choose a photo.');
  const saved = await storage.saveImage(req.file.buffer, 'categories');
  await query('UPDATE categories SET image=$2, image_key=$3, updated_at=NOW() WHERE id=$1', [id, saved.small, saved.key]);
  storage.deleteImage(c.image_key).catch(() => {});
  res.json({ image: saved.small });
};

exports.removeImage = async (req, res) => {
  const id = int(req.params.id);
  const c = (await query('SELECT image_key FROM categories WHERE id=$1', [id])).rows[0];
  if (!c) throw new HttpError('Category not found', 404);
  await query("UPDATE categories SET image='', image_key='', updated_at=NOW() WHERE id=$1", [id]);
  storage.deleteImage(c.image_key).catch(() => {});
  res.json({ ok: true });
};
