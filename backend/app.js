// Builds the Express app: security, sessions, API routes, payment routes and the website files.
const express = require('express');
const compression = require('compression');
const session = require('express-session');
const config = require('./config');
const { query, pool } = require('./db');
const SessionStore = require('./db/session-store');
const migrate = require('./db/migrate');
const security = require('./middleware/security');
const limit = require('./middleware/rate-limit');
const { loadCustomer } = require('./middleware/auth');
const { errorHandler } = require('./middleware/errors');
const orders = require('./services/orders');
const platform = require('./platform');

const app = express();
app.disable('x-powered-by');
if (config.trustProxy) app.set('trust proxy', 1);

app.use(security.headers);
if (!platform.isWorkers) app.use(compression()); // Cloudflare compresses responses itself

// Health check: https://zeekaboo.com/healthz → {"ok":true,"database":"ok","dbMs":…} when the Worker and the database
// both answer; 503 {"ok":false,"database":"error"} when the database cannot be reached (details in the Worker log).
app.get('/healthz', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const t = Date.now();
  try {
    await query('SELECT 1');
    res.json({ ok: true, database: 'ok', dbMs: Date.now() - t, runtime: platform.runtime, time: new Date().toISOString() });
  } catch (e) {
    console.error('[healthz] database check failed:', e && (e.stack || e.message));
    res.status(503).json({ ok: false, database: 'error', runtime: platform.runtime, time: new Date().toISOString() });
  }
});

app.use(express.json({ limit: '300kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

// Payment gateway (before sessions/CSRF: PayFast posts here from its own site; messages are checked by signature)
app.use('/pay', require('./routes/payments.routes'));

// Login sessions for admins and customers, stored in PostgreSQL
app.use('/api', session({
  store: new SessionStore(),
  name: 'zk_sid',
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  proxy: config.trustProxy,
  cookie: { httpOnly: true, sameSite: 'lax', secure: config.isProd, maxAge: 14 * 24 * 3600 * 1000, path: '/' },
}));
app.use('/api', limit.api, security.csrf, loadCustomer);
app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api/account', require('./routes/customer.routes'));
app.use('/api', require('./routes/store.routes'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.use('/', require('./routes/site.routes'));
app.use(errorHandler);

async function ensureAdmin() {
  // Locked out? Set ADMIN_RESET=true with ADMIN_EMAIL and a new ADMIN_PASSWORD, restart once, log in, then remove ADMIN_RESET and ADMIN_PASSWORD.
  if (String(process.env.ADMIN_RESET).toLowerCase() === 'true' && config.admin.email && config.admin.password.length >= 10) {
    const bcrypt = require('bcryptjs');
    await query(`INSERT INTO admins(email, name, password_hash, role, active) VALUES ($1,$2,$3,'owner',TRUE)
      ON CONFLICT (email) DO UPDATE SET password_hash=EXCLUDED.password_hash, role='owner', active=TRUE`, [config.admin.email, config.admin.name, await bcrypt.hash(config.admin.password, 12)]);
    console.log('ADMIN_RESET: owner password set for', config.admin.email, '– now remove ADMIN_RESET and ADMIN_PASSWORD and restart.');
    return;
  }
  const n = (await query('SELECT COUNT(*) AS n FROM admins')).rows[0].n;
  if (n > 0) return;
  if (config.admin.email && config.admin.password.length >= 10) {
    const bcrypt = require('bcryptjs');
    await query("INSERT INTO admins(email, name, password_hash, role) VALUES ($1,$2,$3,'owner')", [config.admin.email, config.admin.name, await bcrypt.hash(config.admin.password, 12)]);
    console.log('Created the first owner account:', config.admin.email, '– you can now remove ADMIN_PASSWORD from the environment.');
  } else {
    console.log('No admin account yet. Run:  npm run create-admin -- you@example.com "a-long-password" "Your Name"  (or set ADMIN_EMAIL and ADMIN_PASSWORD, min 10 characters, and restart).');
  }
}

// Regular jobs: cancel online orders unpaid for 24 hours, and remove expired login sessions.
// Node.js: run every hour by start(). Cloudflare: run by the Cron Trigger in wrangler.jsonc (worker/index.js → scheduled).
async function runScheduledJobs() {
  await orders.cancelStaleOnlineOrders().catch((e) => console.error('Stale order job failed:', e.message));
  await query('DELETE FROM sessions WHERE expire < NOW()').catch((e) => console.error('Session cleanup failed:', e.message));
}

async function start() {
  await migrate();
  await ensureAdmin();
  if (config.seedSampleData && (await query('SELECT COUNT(*) AS n FROM categories')).rows[0].n === 0) await require('./db/seed').seed();
  const server = app.listen(config.port, () => console.log(`Zeekaboo running at ${config.baseUrl} (port ${config.port}, ${config.env})`));
  server.keepAliveTimeout = 65000;
  const job = () => orders.cancelStaleOnlineOrders().catch((e) => console.error('Stale order job failed:', e.message));
  setInterval(job, 60 * 60 * 1000).unref();
  setTimeout(job, 60 * 1000).unref();
  const stop = () => { server.close(() => pool.end().then(() => process.exit(0))); setTimeout(() => process.exit(1), 10000).unref(); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
  return server;
}

module.exports = { app, start, runScheduledJobs, ensureAdmin };
