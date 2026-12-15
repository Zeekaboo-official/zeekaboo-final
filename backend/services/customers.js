// Customer accounts: sign up, log in, profile, saved addresses and password reset.
const bcrypt = require('bcryptjs');
const { query, tx } = require('../db');
const { str, isEmail, normalizePhone, token, sha256, int } = require('../utils/helpers');
const { HttpError } = require('../utils/errors');

const PUBLIC = 'id, email, name, phone, status, created_at';
const MIN_PASSWORD = 8;

function checkPassword(p) {
  const s = String(p || '');
  if (s.length < MIN_PASSWORD) throw new HttpError(`Password must be at least ${MIN_PASSWORD} characters.`);
  if (s.length > 200) throw new HttpError('Password is too long.');
  return s;
}

// Checks the sign-up form and hashes the password (used directly, or before an email code is sent)
async function prepareRegistration({ name, email, phone, password }) {
  const n = str(name, 80); const e = str(email, 160).toLowerCase(); const ph = phone ? normalizePhone(phone) : '';
  if (n.length < 2) throw new HttpError('Please enter your name.');
  if (!isEmail(e)) throw new HttpError('Please enter a valid email address.');
  if (phone && !ph) throw new HttpError('Please enter a valid mobile number (03xx xxxxxxx).');
  const pw = checkPassword(password);
  if ((await query('SELECT 1 FROM customers WHERE email=$1', [e])).rows.length) throw new HttpError('An account with this email already exists. Please log in.', 409);
  return { name: n, email: e, phone: ph || '', hash: await bcrypt.hash(pw, 12) };
}

async function register(input) {
  return createAccount(await prepareRegistration(input));
}

async function createAccount({ name: n, email: e, phone: ph, hash }) {
  try {
    const r = await query('INSERT INTO customers(email, name, phone, password_hash) VALUES ($1,$2,$3,$4) RETURNING id', [e, n, ph || '', hash]);
    return (await query(`SELECT ${PUBLIC} FROM customers WHERE id=$1`, [r.insertId])).rows[0];
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError('An account with this email already exists. Please log in.', 409);
    throw err;
  }
}

// A fixed hash so a wrong email takes as long as a wrong password (does not reveal which emails have accounts)
let DUMMY = null;

async function login(email, password) {
  const r = await query('SELECT * FROM customers WHERE email=$1', [str(email, 160).toLowerCase()]);
  const c = r.rows[0];
  if (!DUMMY) DUMMY = await bcrypt.hash('not-a-real-password', 12);
  const ok = await bcrypt.compare(String(password || ''), c ? c.password_hash : DUMMY);
  if (!c || !ok) throw new HttpError('Wrong email or password.', 401);
  if (c.status !== 'active') throw new HttpError('This account is blocked. Please contact us.', 403);
  await query('UPDATE customers SET last_login_at=NOW() WHERE id=$1', [c.id]);
  return { id: c.id, email: c.email, name: c.name, phone: c.phone };
}

async function updateProfile(id, { name, phone }) {
  const n = str(name, 80); const ph = phone ? normalizePhone(phone) : '';
  if (n.length < 2) throw new HttpError('Please enter your name.');
  if (phone && !ph) throw new HttpError('Please enter a valid mobile number (03xx xxxxxxx).');
  await query('UPDATE customers SET name=$2, phone=$3, updated_at=NOW() WHERE id=$1', [id, n, ph || '']);
  return (await query(`SELECT ${PUBLIC} FROM customers WHERE id=$1`, [id])).rows[0];
}

async function changePassword(id, current, next) {
  const r = await query('SELECT password_hash FROM customers WHERE id=$1', [id]);
  if (!r.rows[0] || !(await bcrypt.compare(String(current || ''), r.rows[0].password_hash))) throw new HttpError('Current password is wrong.');
  await query('UPDATE customers SET password_hash=$2, updated_at=NOW() WHERE id=$1', [id, await bcrypt.hash(checkPassword(next), 12)]);
}

// ---- addresses ----
async function listAddresses(customerId) {
  return (await query('SELECT id, label, name, phone, city, address, is_default FROM customer_addresses WHERE customer_id=$1 ORDER BY is_default DESC, id', [customerId])).rows;
}

function addressInput(b, cities) {
  const a = { label: str(b.label, 40) || 'Home', name: str(b.name, 80), phone: normalizePhone(b.phone), city: str(b.city, 60), address: str(b.address, 300), is_default: Boolean(b.is_default) };
  if (a.name.length < 2) throw new HttpError('Please enter the name for this address.');
  if (!a.phone) throw new HttpError('Please enter a valid mobile number (03xx xxxxxxx).');
  if (!a.city || (cities && !cities.includes(a.city))) throw new HttpError('Please choose a city.');
  if (a.address.length < 8) throw new HttpError('Please enter the full address.');
  return a;
}

async function saveAddress(customerId, id, body, cities) {
  const a = addressInput(body, cities);
  return tx(async (c) => {
    const count = (await c.query('SELECT COUNT(*) AS n FROM customer_addresses WHERE customer_id=$1', [customerId])).rows[0].n;
    if (!id && count >= 10) throw new HttpError('You can save up to 10 addresses.');
    if (a.is_default || count === 0) { a.is_default = true; await c.query('UPDATE customer_addresses SET is_default=FALSE WHERE customer_id=$1', [customerId]); }
    if (id) {
      const r = await c.query('UPDATE customer_addresses SET label=$3, name=$4, phone=$5, city=$6, address=$7, is_default=$8, updated_at=NOW() WHERE id=$1 AND customer_id=$2',
        [int(id), customerId, a.label, a.name, a.phone, a.city, a.address, a.is_default]);
      if (!r.rowCount) throw new HttpError('Address not found', 404);
      return int(id);
    }
    const r = await c.query('INSERT INTO customer_addresses(customer_id, label, name, phone, city, address, is_default) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',
      [customerId, a.label, a.name, a.phone, a.city, a.address, a.is_default]);
    return r.insertId;
  });
}

async function deleteAddress(customerId, id) {
  await tx(async (c) => {
    const r = (await c.query('SELECT is_default FROM customer_addresses WHERE id=$1 AND customer_id=$2', [int(id), customerId])).rows[0];
    if (!r) throw new HttpError('Address not found', 404);
    await c.query('DELETE FROM customer_addresses WHERE id=$1 AND customer_id=$2', [int(id), customerId]);
    if (r.is_default) await c.query('UPDATE customer_addresses SET is_default=TRUE WHERE id = (SELECT id FROM customer_addresses WHERE customer_id=$1 ORDER BY id LIMIT 1)', [customerId]);
  });
}

// ---- password reset ----
// Returns the reset token (to email) or null if there is no such active account. Callers must answer the same either way.
async function createResetToken(email) {
  const c = (await query("SELECT id, email, name FROM customers WHERE email=$1 AND status='active'", [str(email, 160).toLowerCase()])).rows[0];
  if (!c) return null;
  const t = token(32);
  await query('UPDATE password_resets SET used_at=NOW() WHERE customer_id=$1 AND used_at IS NULL', [c.id]);
  await query("INSERT INTO password_resets(customer_id, token_hash, expires_at) VALUES ($1,$2, NOW() + INTERVAL '1 hour')", [c.id, sha256(t)]);
  return { customer: c, token: t };
}

async function resetPassword(t, password) {
  const pw = checkPassword(password);
  return tx(async (c) => {
    const r = (await c.query('SELECT * FROM password_resets WHERE token_hash=$1 FOR UPDATE', [sha256(str(t, 100))])).rows[0];
    if (!r || r.used_at || new Date(r.expires_at) < new Date()) throw new HttpError('This reset link is invalid or has expired. Please ask for a new one.');
    await c.query('UPDATE password_resets SET used_at=NOW() WHERE id=$1', [r.id]);
    await c.query('UPDATE customers SET password_hash=$2, updated_at=NOW() WHERE id=$1', [r.customer_id, await bcrypt.hash(pw, 12)]);
    return r.customer_id;
  });
}

// ---- orders of a customer ----
async function listOrders(customerId) {
  return (await query(`SELECT number, access_token AS token, status, payment_method, payment_status, total, created_at,
      (SELECT CAST(SUM(qty) AS INTEGER) FROM order_items i WHERE i.order_id=orders.id) AS items
    FROM orders WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 200`, [customerId])).rows;
}

// "Log in with a code": the active account for this email, or null
async function findActive(email) {
  const r = await query('SELECT id, email, name, phone, status FROM customers WHERE email=$1', [str(email, 160).toLowerCase()]);
  const c = r.rows[0];
  return c && c.status === 'active' ? c : null;
}

async function touchLogin(id) { await query('UPDATE customers SET last_login_at=NOW() WHERE id=$1', [id]); }

module.exports = { prepareRegistration, createAccount, findActive, touchLogin, register, login, updateProfile, changePassword, listAddresses, saveAddress, deleteAddress, createResetToken, resetPassword, listOrders, checkPassword, PUBLIC };
