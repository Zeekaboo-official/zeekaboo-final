// Admin login, logout, own profile and password.
const bcrypt = require('bcryptjs');
const { query } = require('../../db');
const { str, isEmail } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

let DUMMY = null;

exports.login = async (req, res) => {
  const email = str(req.body.email, 160).toLowerCase();
  const a = (await query('SELECT * FROM admins WHERE email=$1', [email])).rows[0];
  if (!DUMMY) DUMMY = await bcrypt.hash('not-a-real-password', 12);
  const ok = await bcrypt.compare(String(req.body.password || ''), a ? a.password_hash : DUMMY);
  if (!a || !ok || !a.active) throw new HttpError('Wrong email or password.', 401);
  await new Promise((resolve, reject) => {
    const customerId = req.session.customerId;
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.adminId = a.id;
      if (customerId) req.session.customerId = customerId;
      resolve();
    });
  });
  await query('UPDATE admins SET last_login_at=NOW() WHERE id=$1', [a.id]);
  res.json({ ok: true, admin: { id: a.id, email: a.email, name: a.name, role: a.role } });
};

exports.logout = (req, res) => { delete req.session.adminId; res.json({ ok: true }); };

exports.me = async (req, res) => {
  const { storeName } = await require('../../services/settings').getSettings();
  res.json({ admin: { id: req.admin.id, email: req.admin.email, name: req.admin.name, role: req.admin.role }, storeName });
};

exports.password = async (req, res) => {
  const next = String(req.body.next || '');
  if (next.length < 10) throw new HttpError('New password must be at least 10 characters.');
  const r = await query('SELECT password_hash FROM admins WHERE id=$1', [req.admin.id]);
  if (!(await bcrypt.compare(String(req.body.current || ''), r.rows[0].password_hash))) throw new HttpError('Current password is wrong.');
  await query('UPDATE admins SET password_hash=$2, updated_at=NOW() WHERE id=$1', [req.admin.id, await bcrypt.hash(next, 12)]);
  res.json({ ok: true });
};

exports.profile = async (req, res) => {
  const name = str(req.body.name, 80); const email = str(req.body.email, 160).toLowerCase();
  if (name.length < 2) throw new HttpError('Please enter your name.');
  if (!isEmail(email)) throw new HttpError('Please enter a valid email address.');
  try { await query('UPDATE admins SET name=$2, email=$3, updated_at=NOW() WHERE id=$1', [req.admin.id, name, email]); } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new HttpError('Another admin already uses this email.'); throw e;
  }
  res.json({ admin: { id: req.admin.id, email, name, role: req.admin.role } });
};
