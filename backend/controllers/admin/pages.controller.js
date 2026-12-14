// Admin: information pages (shipping, returns, privacy, terms, contact, about, and new pages).
const { query } = require('../../db');
const { slugify, str } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

exports.list = async (req, res) => res.json({ items: (await query('SELECT slug, title, body, updated_at FROM pages ORDER BY title')).rows });

exports.save = async (req, res) => {
  const slug = slugify(req.params.slug);
  const title = str(req.body.title, 120);
  if (!title) throw new HttpError('Title is required.');
  await query('INSERT INTO pages(slug, title, body, updated_at) VALUES ($1,$2,$3,NOW()) ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title, body=EXCLUDED.body, updated_at=NOW()',
    [slug, title, str(req.body.body, 20000)]);
  res.json({ ok: true, slug });
};

exports.remove = async (req, res) => { await query('DELETE FROM pages WHERE slug=$1', [slugify(req.params.slug)]); res.json({ ok: true }); };
