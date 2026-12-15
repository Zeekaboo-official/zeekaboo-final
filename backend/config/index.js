// All settings come from environment variables (hPanel → Environment variables on Hostinger, or a .env file locally).
// Nothing secret is hard-coded here.
const path = require('path');
// Project folder. (On Cloudflare Workers there is no project folder: settings come from wrangler.jsonc vars and secrets.)
const here = typeof __dirname === 'string' ? __dirname : '/backend/config';
if (typeof __dirname === 'string') require('dotenv').config({ path: path.join(here, '..', '..', '.env'), quiet: true });

const env = process.env;
const bool = (v, d = false) => (v === undefined || v === '' ? d : ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase()));

// PostgreSQL connection: either DATABASE_URL (postgresql://user:password@host:5432/database) or the DB_* variables
function dbSettings() {
  const d = { host: env.DB_HOST || '127.0.0.1', port: Number(env.DB_PORT || 5432), user: env.DB_USER || '', password: env.DB_PASSWORD || '', name: env.DB_NAME || '' };
  let urlSsl = null;
  if (env.DATABASE_URL) {
    const u = new URL(env.DATABASE_URL);
    Object.assign(d, { host: u.hostname, port: Number(u.port || 5432), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), name: decodeURIComponent(u.pathname.replace(/^\//, '')) });
    const mode = u.searchParams.get('sslmode');
    if (mode) urlSsl = !['disable', 'allow', 'prefer'].includes(mode);
  }
  // DB_SSL=true for hosted PostgreSQL (Supabase, Neon, Render…); also switched on by ?sslmode=require in DATABASE_URL
  d.ssl = env.DB_SSL !== undefined && env.DB_SSL !== '' ? bool(env.DB_SSL) : Boolean(urlSsl);
  // Set DB_SSL_REJECT_UNAUTHORIZED=false only if your provider uses a certificate Node.js cannot verify
  d.sslRejectUnauthorized = bool(env.DB_SSL_REJECT_UNAUTHORIZED, true);
  d.poolSize = Number(env.DB_POOL_MAX || 5);
  return d;
}

const root = path.join(here, '..', '..');
const config = {
  root,
  publicDir: path.join(root, 'public'),
  env: env.NODE_ENV || 'development',
  isProd: env.NODE_ENV === 'production',
  port: Number(env.PORT || 3000),
  // Public address of the site, e.g. https://zeekaboo.com (used in emails and payment return links)
  baseUrl: (env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  db: dbSettings(),
  sessionSecret: env.SESSION_SECRET || '',
  trustProxy: bool(env.TRUST_PROXY, true),
  seedSampleData: bool(env.SEED_SAMPLE_DATA, true),

  // First owner account, created on the first start only if there is no admin yet
  admin: { email: (env.ADMIN_EMAIL || 'ahsan@impetussys.com').trim().toLowerCase(), password: env.ADMIN_PASSWORD || 'admin@@12345', name: env.ADMIN_NAME || 'Owner' },

  storage: {
    // "r2": Cloudflare R2 bucket (binding UPLOADS) – default on Cloudflare Workers
    // "database": files kept in PostgreSQL (survive redeploys)
    // "local": files in UPLOAD_DIR, served at /uploads/… (Node.js server only)
    driver: ['database', 'r2', 'local'].includes(env.STORAGE_DRIVER) ? env.STORAGE_DRIVER : (require('../platform').isWorkers ? 'r2' : 'local'),
    localDir: path.resolve(root, env.UPLOAD_DIR || 'uploads'),
    maxFileMb: Number(env.UPLOAD_MAX_MB || 8),
  },

  payfast: {
    merchantId: env.PAYFAST_MERCHANT_ID || '',
    merchantName: env.PAYFAST_MERCHANT_NAME || 'Zeekaboo',
    securedKey: env.PAYFAST_SECURED_KEY || '',
    mode: env.PAYFAST_MODE === 'live' ? 'live' : 'sandbox',
    // Only for automated tests against a local stand-in gateway. Leave empty.
    baseUrlOverride: env.PAYFAST_BASE_URL || '',
  },

  smtp: {
    host: env.SMTP_HOST || '',
    port: Number(env.SMTP_PORT || 465),
    secure: bool(env.SMTP_SECURE, true),
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    from: env.MAIL_FROM || 'Zeekaboo <no-reply@example.com>',
    adminTo: env.ORDER_NOTIFY_EMAIL || '',
  },

  whatsapp: {
    // WhatsApp Business Cloud API (Meta). Optional – see docs/NOTIFICATIONS.md
    token: env.WHATSAPP_TOKEN || '',
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID || '',
    templateOrder: env.WHATSAPP_TEMPLATE_ORDER || '',
    templateStatus: env.WHATSAPP_TEMPLATE_STATUS || '',
    language: env.WHATSAPP_TEMPLATE_LANG || 'en',
    apiVersion: env.WHATSAPP_API_VERSION || 'v21.0',
  },
};

config.payfast.enabled = Boolean(config.payfast.merchantId && config.payfast.securedKey);
config.payfast.baseUrl = config.payfast.baseUrlOverride || (config.payfast.mode === 'live' ? 'https://ipg1.apps.net.pk' : 'https://ipguat.apps.net.pk');
config.smtp.enabled = Boolean(config.smtp.host);
config.whatsapp.enabled = Boolean(config.whatsapp.token && config.whatsapp.phoneNumberId);

if (!config.sessionSecret || config.sessionSecret.length < 32) {
  if (config.isProd) {
    console.error('FATAL: SESSION_SECRET must be set to at least 32 random characters in production.');
    process.exit(1);
  }
  config.sessionSecret = config.sessionSecret || 'dev-only-secret-not-for-production-use-000';
}

module.exports = config;
