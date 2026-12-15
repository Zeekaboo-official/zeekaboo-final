// Email one-time codes (OTP) for customer accounts:
//   • sign-up: the account is only created after the customer types the 6-digit code sent to their email
//   • log in with a code: instead of the password, a code is sent to the account's email
// Security: codes come from a secure random generator, are stored only as an HMAC (SESSION_SECRET is the key), expire
// after 10 minutes, allow 5 wrong tries, work once, and a new code replaces the old one. Per email: one code per
// 60 seconds and at most 5 codes per hour (counted in the database, so it holds on every server). Codes are never
// written to logs. Needs email sending (SMTP_* settings); without it the shop keeps the normal sign-up and log-in.
// Table: database/migrations/006_otp_codes.sql
const crypto = require('crypto');
const config = require('../config');
const { query } = require('../db');
const mailer = require('./mailer');
const { getSettings } = require('./settings');
const { HttpError } = require('../utils/errors');

const TTL_MIN = 10; const MAX_TRIES = 5; const RESEND_SEC = 60; const MAX_PER_HOUR = 5;

const enabled = () => Boolean(config.smtp.enabled);
const hash = (purpose, email, code) => crypto.createHmac('sha256', config.sessionSecret || 'dev-only').update(`${purpose}|${email}|${code}`).digest('hex');
const notSetUp = (e) => e && (e.code === '42P01' || e.pgCode === '42P01');
const unavailable = () => new HttpError('Email codes are not available right now. Please try again later.', 503);

// Creates and emails a new code. Throws 429 when codes were asked for too often.
async function send(purpose, email, payload = '') {
  let recent;
  try {
    recent = (await query(`SELECT COUNT(*)::int AS n, EXTRACT(EPOCH FROM (NOW() - MAX(created_at)))::int AS ago
      FROM otp_codes WHERE purpose=$1 AND email=$2 AND created_at > NOW() - INTERVAL '1 hour'`, [purpose, email])).rows[0];
  } catch (e) { if (notSetUp(e)) { console.error('OTP table missing: run database/migrations/006_otp_codes.sql'); throw unavailable(); } throw e; }
  if (recent.n && recent.ago !== null && recent.ago < RESEND_SEC) throw Object.assign(new HttpError(`Please wait ${RESEND_SEC - recent.ago} seconds before asking for a new code.`, 429), { retryIn: RESEND_SEC - recent.ago });
  if (recent.n >= MAX_PER_HOUR) throw new HttpError('Too many codes were sent to this email. Please try again in an hour.', 429);
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  // the newest code is the only one that works
  await query("UPDATE otp_codes SET used_at=NOW() WHERE purpose=$1 AND email=$2 AND used_at IS NULL", [purpose, email]);
  const row = (await query(`INSERT INTO otp_codes(purpose, email, code_hash, payload, expires_at) VALUES ($1,$2,$3,$4, NOW() + INTERVAL '${TTL_MIN} minutes') RETURNING id`, [purpose, email, hash(purpose, email, code), payload])).rows[0];
  const s = await getSettings();
  const what = purpose === 'register' ? 'confirm your email and create your account' : 'log in to your account';
  const ok = await mailer.send(email, `${code} is your ${s.storeName} code`, mailer.layout('Your code', `
    <p>Use this code to ${what}:</p>
    <p style="font-size:32px;font-weight:800;letter-spacing:8px;margin:18px 0">${code}</p>
    <p>It works for ${TTL_MIN} minutes and only once. If you did not ask for it, you can ignore this email – nobody can use it without access to your inbox.</p>`, s.storeName));
  if (!ok) { await query('DELETE FROM otp_codes WHERE id=$1', [row.id]); throw new HttpError('We could not send the email. Please check the address and try again.', 502); }
  return { expiresIn: TTL_MIN * 60, resendIn: RESEND_SEC };
}

// Checks a code. Returns the code's payload on success; throws a clear error otherwise.
async function verify(purpose, email, code) {
  const c = String(code || '').replace(/\D/g, '');
  if (c.length !== 6) throw new HttpError('Please enter the 6-digit code from the email.');
  let row;
  try {
    row = (await query(`SELECT id, code_hash, payload, attempts, expires_at < NOW() AS expired FROM otp_codes
      WHERE purpose=$1 AND email=$2 AND used_at IS NULL ORDER BY id DESC LIMIT 1`, [purpose, email])).rows[0];
  } catch (e) { if (notSetUp(e)) throw unavailable(); throw e; }
  if (!row) throw new HttpError('This code is no longer valid. Please ask for a new code.', 400);
  if (row.expired) throw new HttpError('This code has expired. Please ask for a new code.', 400);
  if (row.attempts >= MAX_TRIES) throw new HttpError('Too many wrong codes. Please ask for a new code.', 429);
  const good = crypto.timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(hash(purpose, email, c)));
  if (!good) {
    const a = (await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id=$1 RETURNING attempts', [row.id])).rows[0].attempts;
    const left = MAX_TRIES - a;
    throw new HttpError(left > 0 ? `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong codes. Please ask for a new code.', left > 0 ? 400 : 429);
  }
  // use it exactly once (two requests at the same moment cannot both pass)
  const used = await query('UPDATE otp_codes SET used_at=NOW() WHERE id=$1 AND used_at IS NULL RETURNING id', [row.id]);
  if (!used.rows.length) throw new HttpError('This code has already been used. Please ask for a new code.', 400);
  await query("DELETE FROM otp_codes WHERE created_at < NOW() - INTERVAL '2 days'"); // tidy up old codes
  return row.payload;
}

module.exports = { enabled, send, verify, TTL_MIN };
