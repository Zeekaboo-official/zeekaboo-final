// Admin: discount codes.
const { query } = require('../../db');
const { str, int } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

exports.list = async (req, res) => res.json({ items: (await query('SELECT * FROM coupons ORDER BY id DESC')).rows });

function input(b) {
  const code = str(b.code, 40).toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) throw new HttpError('Code must be 3–40 letters or numbers.');
  const type = b.type === 'fixed' ? 'fixed' : 'percent';
  const value = int(b.value);
  if (value <= 0 || (type === 'percent' && value > 90) || value > 10000000) throw new HttpError(type === 'percent' ? 'Percent must be between 1 and 90.' : 'Enter a valid amount.');
  const date = (v) => { if (!v) return null; const d = new Date(v); if (Number.isNaN(d.getTime())) throw new HttpError('Enter a valid date.'); return d; };
  const c = { code, type, value, min_order: Math.max(0, int(b.min_order)), max_uses: b.max_uses ? Math.max(1, int(b.max_uses)) : null, starts_at: date(b.starts_at), ends_at: date(b.ends_at), active: b.active === undefined ? true : Boolean(b.active) };
  if (c.starts_at && c.ends_at && c.ends_at <= c.starts_at) throw new HttpError('The end date must be after the start date.');
  return c;
}

exports.create = async (req, res) => {
  const c = input(req.body);
  try {
    const r = await query('INSERT INTO coupons(code, type, value, min_order, max_uses, starts_at, ends_at, active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',
      [c.code, c.type, c.value, c.min_order, c.max_uses, c.starts_at, c.ends_at, c.active]);
    res.status(201).json({ ok: true, id: r.insertId });
  } catch (e) { if (e.code === 'ER_DUP_ENTRY') throw new HttpError('This code already exists.'); throw e; }
};

exports.update = async (req, res) => {
  const c = input(req.body);
  let r;
  try {
    r = await query('UPDATE coupons SET code=$2, type=$3, value=$4, min_order=$5, max_uses=$6, starts_at=$7, ends_at=$8, active=$9 WHERE id=$1',
      [int(req.params.id), c.code, c.type, c.value, c.min_order, c.max_uses, c.starts_at, c.ends_at, c.active]);
  } catch (e) { if (e.code === 'ER_DUP_ENTRY') throw new HttpError('This code already exists.'); throw e; }
  if (!r.rowCount) throw new HttpError('Code not found', 404);
  res.json({ ok: true });
};

exports.remove = async (req, res) => { await query('DELETE FROM coupons WHERE id=$1', [int(req.params.id)]); res.json({ ok: true }); };
