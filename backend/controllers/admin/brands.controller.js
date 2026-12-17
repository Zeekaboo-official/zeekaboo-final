// Admin: brands (Admin → Brands). Needs database/migrations/009_catalog_v6.sql.
const { query } = require('../../db');
const storage = require('../../services/storage');
const catalog = require('../../services/catalog');
const { slugify, str, int } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

async function ready() {
  if (!(await catalog.features()).v6) throw new HttpError('Brands need the database update database/migrations/009_catalog_v6.sql. Run it once in the Neon SQL Editor, then reload this page.', 409);
}

exports.list = async (req, res) => {
  if (!(await catalog.features()).v6) return res.json({ items: [], ready: false });
  res.json({ items: await catalog.listBrands({ all: true }), ready: true });
};

function input(b) {
  const name = str(b.name, 100);
  if (name.length < 2) throw new HttpError('Brand name is required.');
  return { name, slug: slugify(b.slug || name), description: str(b.description, 600), featured: Boolean(b.featured), position: int(b.position, 0), active: b.active === undefined ? true : Boolean(b.active) };
}
const dup = (e) => e && (e.code === 'ER_DUP_ENTRY' || e.code === '23505');

exports.create = async (req, res) => {
  await ready();
  const b = input(req.body || {});
  try {
    const r = await query('INSERT INTO brands(name, slug, description, featured, position, active) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [b.name, b.slug, b.description, b.featured, b.position, b.active]);
    res.status(201).json({ id: r.insertId, slug: b.slug });
  } catch (e) { if (dup(e)) throw new HttpError('A brand with this link name already exists.'); throw e; }
};

exports.update = async (req, res) => {
  await ready();
  const b = input(req.body || {});
  let r;
  try {
    r = await query('UPDATE brands SET name=$2, slug=$3, description=$4, featured=$5, position=$6, active=$7, updated_at=NOW() WHERE id=$1', [int(req.params.id), b.name, b.slug, b.description, b.featured, b.position, b.active]);
  } catch (e) { if (dup(e)) throw new HttpError('A brand with this link name already exists.'); throw e; }
  if (!r.rowCount) throw new HttpError('Brand not found', 404);
  res.json({ ok: true });
};

// Deleting a brand keeps its products (they simply have no brand afterwards)
exports.remove = async (req, res) => {
  await ready();
  const b = (await query('SELECT logo_key FROM brands WHERE id=$1', [int(req.params.id)])).rows[0];
  if (!b) throw new HttpError('Brand not found', 404);
  await query('DELETE FROM brands WHERE id=$1', [int(req.params.id)]);
  storage.deleteImage(b.logo_key).catch(() => {});
  res.json({ ok: true });
};

exports.setLogo = async (req, res) => {
  await ready();
  const id = int(req.params.id);
  const b = (await query('SELECT logo_key FROM brands WHERE id=$1', [id])).rows[0];
  if (!b) throw new HttpError('Brand not found', 404);
  if (!req.file) throw new HttpError('Choose a picture.');
  const saved = await storage.saveImage(req.file.buffer, 'brands');
  await query('UPDATE brands SET logo=$2, logo_key=$3, updated_at=NOW() WHERE id=$1', [id, saved.small, saved.key]);
  storage.deleteImage(b.logo_key).catch(() => {});
  res.json({ logo: saved.small });
};
