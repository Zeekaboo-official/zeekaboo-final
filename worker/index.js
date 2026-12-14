// Cloudflare Workers entry point.
//
// How the site runs on Cloudflare:
//  • public/ (HTML, CSS, JS, images, fonts) is served directly by Workers Static Assets (see "assets" in wrangler.jsonc).
//  • Everything else – /api/…, /pay/…, /uploads/…, /media/…, short addresses like /shop, sitemap, 404 page – runs the
//    SAME Express app as the Node.js server (backend/app.js), through Cloudflare's Node.js HTTP server support.
//  • PostgreSQL is reached through Hyperdrive (binding HYPERDRIVE), uploaded photos are stored in R2 (binding UPLOADS).
//  • A Cron Trigger runs the hourly jobs (cancel unpaid online orders after 24 h, remove expired sessions).
import { httpServerHandler } from 'cloudflare:node';
import platform from '../backend/platform.js';
import backend from '../backend/app.js';
import db from '../backend/db/index.js';

const { app, runScheduledJobs, ensureAdmin } = backend;

// First owner account without a terminal: if the secrets ADMIN_EMAIL and ADMIN_PASSWORD are set and the database has
// no admin yet, it is created on the first request (checked once per Worker instance). Remove ADMIN_PASSWORD afterwards.
let adminChecked = false;
async function firstAdmin() {
  if (adminChecked) return;
  adminChecked = true;
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return;
  try { await ensureAdmin(); } catch (e) { adminChecked = false; console.error('First admin check failed:', e.message); }
}
const handler = httpServerHandler(app.listen(8080));

export default {
  async fetch(request, env, ctx) {
    platform.bindings = env;
    // Tell Express the real protocol and visitor IP (used for secure cookies and rate limits).
    // Any X-Forwarded-* sent by the visitor is replaced, so it cannot be faked.
    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''));
    headers.set('X-Forwarded-For', request.headers.get('CF-Connecting-IP') || '127.0.0.1');
    const req = new Request(request, { headers });
    return db.runWithRequestDb(async () => { await firstAdmin(); return handler.fetch(req, env, ctx); }, ctx);
  },

  // Cron Trigger (wrangler.jsonc → triggers.crons)
  async scheduled(event, env, ctx) {
    platform.bindings = env;
    ctx.waitUntil(db.runWithRequestDb(() => runScheduledJobs(), null));
  },
};
