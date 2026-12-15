const crypto = require('crypto');

const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const rs = (n) => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-US');
const token = (bytes = 18) => crypto.randomBytes(bytes).toString('base64url');
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

// Order numbers like ZK-261208-4K7Q (Pakistan date + 4 random characters without look-alike letters)
function orderNumber(date = new Date()) {
  const pk = new Date(date.getTime() + 5 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const d = `${String(pk.getUTCFullYear()).slice(2)}${pad(pk.getUTCMonth() + 1)}${pad(pk.getUTCDate())}`;
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r = '';
  for (const b of crypto.randomBytes(5)) r += abc[b % abc.length];
  return `ZK-${d}-${r}`;
}

// Pakistani mobile: 03xxxxxxxxx / +923xxxxxxxxx / 923xxxxxxxxx → 03xxxxxxxxx (null if not valid)
function normalizePhone(p) {
  const digits = String(p || '').replace(/[^\d+]/g, '');
  const m = digits.match(/^(?:\+?92|0092|0)?(3\d{9})$/);
  return m ? '0' + m[1] : null;
}

const int = (v, d = 0) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };
const str = (v, max = 500) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const isEmail = (e) => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(e);

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Orders are placed only through the website checkout. Older shop texts (seed text, or text typed before this change)
// may still tell customers to order on WhatsApp; those sentences are left out when the texts are shown.
//   all = true  → every sentence that mentions WhatsApp is left out (home page slides and top-bar messages)
//   all = false → only sentences about ordering / buying on WhatsApp or the old green WhatsApp button (info pages);
//                 support sentences such as "send us a photo on WhatsApp" stay.
const WA = /whats\s*app/i;
const ORDERING = /\b(order|orders|ordering|buy|purchase|green button)\b/i;
function withoutWhatsappOrdering(text, all = false) {
  if (!text || !WA.test(text)) return text;
  return String(text).split('\n').map((para) => para.split(/(?<=[.!?])\s+/)
    .filter((sentence) => !(WA.test(sentence) && (all || ORDERING.test(sentence)))).join(' ')).join('\n')
    .replace(/\n{3,}/g, '\n\n').trim();
}

module.exports = { withoutWhatsappOrdering, slugify, esc, rs, token, sha256, orderNumber, normalizePhone, int, str, isEmail, safeEqual };
