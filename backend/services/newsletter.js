// Newsletter sign-ups ("Stay in the Loop!" form in the footer).
// Emails are saved in the newsletter_subscribers table (database/migrations/003_newsletter.sql). No outside email
// service is used: the shop owner sees and exports the list in Admin → Customers → Newsletter subscribers.
const { query } = require('../db');
const { str, isEmail } = require('../utils/helpers');
const { HttpError } = require('../utils/errors');

// PostgreSQL "table does not exist": the 003 migration has not been run on this database yet
const notSetUp = (e) => e && (e.code === '42P01' || e.pgCode === '42P01');

async function subscribe(rawEmail, source = 'footer') {
  const email = str(rawEmail, 190).toLowerCase();
  if (!isEmail(email)) throw new HttpError('Please enter a valid email address.');
  try {
    const r = await query('INSERT INTO newsletter_subscribers(email, source) VALUES ($1,$2) ON CONFLICT (email) DO NOTHING RETURNING id', [email, str(source, 40) || 'footer']);
    return { already: r.rows.length === 0 };
  } catch (e) {
    if (notSetUp(e)) {
      console.error('Newsletter table missing: run database/migrations/003_newsletter.sql');
      throw new HttpError('Sign-up is not available right now. Please try again later.', 503);
    }
    throw e;
  }
}

async function list({ q = '', page = 1, limit = 50 } = {}) {
  const params = []; let where = '';
  if (q) { params.push(`%${str(q, 80).replace(/[%_\\]/g, (m) => '\\' + m)}%`); where = 'WHERE email ILIKE $1'; }
  try {
    const [rows, count] = await Promise.all([
      query(`SELECT id, email, source, created_at FROM newsletter_subscribers ${where} ORDER BY id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
      query(`SELECT COUNT(*) AS n FROM newsletter_subscribers ${where}`, params),
    ]);
    return { items: rows.rows, total: count.rows[0].n, page, limit, ready: true };
  } catch (e) {
    if (notSetUp(e)) return { items: [], total: 0, page, limit, ready: false };
    throw e;
  }
}

async function all() {
  try { return (await query('SELECT email, source, created_at FROM newsletter_subscribers ORDER BY id')).rows; } catch (e) { if (notSetUp(e)) return []; throw e; }
}

async function remove(id) {
  const r = await query('DELETE FROM newsletter_subscribers WHERE id=$1', [id]);
  return r.rowCount > 0;
}

module.exports = { subscribe, list, all, remove };
