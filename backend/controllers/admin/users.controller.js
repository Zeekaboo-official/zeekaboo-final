// Admin: admin users (owner only). Owners can do everything; staff cannot change settings, payments or admin users.
const bcrypt = require('bcryptjs');
const { query } = require('../../db');
const { str, int, isEmail } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

exports.list = async (req, res) => res.json({ items: (await query('SELECT id, email, name, role, active, last_login_at, created_at FROM admins ORDER BY id')).rows });

exports.create = async (req, res) => {
  const email = str(req.body.email, 160).toLowerCase(); const name = str(req.body.name, 80); const pw = String(req.body.password || '');
  const role = req.body.role === 'owner' ? 'owner' : 'staff';
  if (!isEmail(email)) throw new HttpError('Enter a valid email.');
  if (name.length < 2) throw new HttpError('Enter a name.');
  if (pw.length < 10) throw new HttpError('Password must be at least 10 characters.');
  try {
    const r = await query('INSERT INTO admins(email, name, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id', [email, name, await bcrypt.hash(pw, 12), role]);
    res.status(201).json({ id: r.insertId });
  } catch (e) { if (e.code === 'ER_DUP_ENTRY') throw new HttpError('An admin with this email already exists.'); throw e; }
};

// Change role, switch on/off, or set a new password for another admin
exports.update = async (req, res) => {
  const id = int(req.params.id);
  const a = (await query('SELECT * FROM admins WHERE id=$1', [id])).rows[0];
  if (!a) throw new HttpError('Admin not found', 404);
  const role = req.body.role === undefined ? a.role : (req.body.role === 'owner' ? 'owner' : 'staff');
  const active = req.body.active === undefined ? a.active : Boolean(req.body.active);
  if (id === req.admin.id && (role !== 'owner' || !active)) throw new HttpError('You cannot remove your own owner access.');
  if (a.role === 'owner' && (role !== 'owner' || !active)) {
    const owners = (await query("SELECT COUNT(*) AS n FROM admins WHERE role='owner' AND active=TRUE")).rows[0].n;
    if (owners <= 1) throw new HttpError('There must always be at least one active owner.');
  }
  await query('UPDATE admins SET role=$2, active=$3, updated_at=NOW() WHERE id=$1', [id, role, active]);
  if (req.body.password) {
    if (String(req.body.password).length < 10) throw new HttpError('Password must be at least 10 characters.');
    await query('UPDATE admins SET password_hash=$2 WHERE id=$1', [id, await bcrypt.hash(String(req.body.password), 12)]);
  }
  res.json({ ok: true });
};
