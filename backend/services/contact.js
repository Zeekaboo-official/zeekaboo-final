// Contact page form ("Send us a message" on /page/contact).
// Messages are saved in the contact_messages table (database/migrations/004_contact_messages.sql) and shown in
// Admin → Customers → Messages. If order emails (SMTP) are set up, the shop also gets an email for each message.
const config = require('../config');
const { query } = require('../db');
const mailer = require('./mailer');
const { getSettings } = require('./settings');
const { str, isEmail, esc } = require('../utils/helpers');
const { HttpError } = require('../utils/errors');

const notSetUp = (e) => e && (e.code === '42P01' || e.pgCode === '42P01');

function clean(input = {}) {
  const m = {
    name: str(input.name, 120), email: str(input.email, 190).toLowerCase(), phone: str(input.phone, 30),
    subject: str(input.subject, 150), message: String(input.message || '').trim().slice(0, 4000),
  };
  const errors = {};
  if (m.name.length < 2) errors.name = 'Please enter your full name.';
  if (!isEmail(m.email)) errors.email = 'Please enter a valid email address.';
  if (m.phone && !/^[+\d][\d\s-]{6,19}$/.test(m.phone)) errors.phone = 'Please enter a valid phone number, or leave it empty.';
  if (m.subject.length < 3) errors.subject = 'Please enter a subject.';
  if (m.message.length < 10) errors.message = 'Please write a message of at least 10 characters.';
  if (Object.keys(errors).length) { const e = new HttpError(Object.values(errors)[0]); e.fields = errors; throw e; }
  return m;
}

async function create(input) {
  const m = clean(input);
  let id;
  try {
    const r = await query('INSERT INTO contact_messages(name, email, phone, subject, message) VALUES ($1,$2,$3,$4,$5) RETURNING id', [m.name, m.email, m.phone, m.subject, m.message]);
    id = r.rows[0].id;
  } catch (e) {
    if (notSetUp(e)) {
      console.error('Contact table missing: run database/migrations/004_contact_messages.sql');
      throw new HttpError('Sorry, messages cannot be sent right now. Please call or WhatsApp us instead.', 503);
    }
    throw e;
  }
  // Email to the shop (only when SMTP is set up). A failed email never loses the message: it is already saved.
  require('../platform').background((async () => {
    const s = await getSettings();
    await mailer.send(config.smtp.adminTo || s.email, `Contact form: ${m.subject}`, mailer.layout('New message from the website', `
      <p><b>${esc(m.name)}</b> · <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>${m.phone ? ` · ${esc(m.phone)}` : ''}</p>
      <p><b>${esc(m.subject)}</b></p><p style="white-space:pre-wrap">${esc(m.message)}</p>
      ${mailer.button(`${config.baseUrl}/admin/customers.html?view=messages`, 'Open messages in admin panel')}`, s.storeName));
  })().catch((e) => console.error('Contact email failed:', e.message)));
  return { id };
}

async function list({ q = '', status = '', page = 1, limit = 30 } = {}) {
  const params = []; const where = [];
  if (status === 'new' || status === 'done') { params.push(status); where.push(`status = $${params.length}`); }
  if (q) { params.push(`%${str(q, 80).replace(/[%_\\]/g, (x) => '\\' + x)}%`); where.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length} OR subject ILIKE $${params.length})`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  try {
    const [rows, count, fresh] = await Promise.all([
      query(`SELECT id, name, email, phone, subject, message, status, created_at FROM contact_messages ${w} ORDER BY id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
      query(`SELECT COUNT(*) AS n FROM contact_messages ${w}`, params),
      query("SELECT COUNT(*) AS n FROM contact_messages WHERE status = 'new'"),
    ]);
    return { items: rows.rows, total: count.rows[0].n, unread: fresh.rows[0].n, page, limit, ready: true };
  } catch (e) {
    if (notSetUp(e)) return { items: [], total: 0, unread: 0, page, limit, ready: false };
    throw e;
  }
}

async function setStatus(id, status) {
  if (!['new', 'done'].includes(status)) throw new HttpError('Unknown status');
  const r = await query('UPDATE contact_messages SET status=$1 WHERE id=$2', [status, id]);
  return r.rowCount > 0;
}

async function remove(id) { return (await query('DELETE FROM contact_messages WHERE id=$1', [id])).rowCount > 0; }

module.exports = { create, list, setStatus, remove };
