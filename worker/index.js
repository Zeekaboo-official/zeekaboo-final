// Cloudflare Workers entry point.
//
// How the site runs on Cloudflare (one Worker):
//  • Static files – the storefront's built CSS/JS (/_next/static/…), images, fonts, videos and the admin panel
//    (public/admin/…) – are served directly by Workers Static Assets from .open-next/assets (see wrangler.jsonc).
//  • /api/…, /pay/…, /uploads/…, /media/…, /admin/, /healthz, /sitemap.xml, /robots.txt run the Express app
//    (backend/app.js) through Cloudflare's Node.js HTTP server support – the same backend as before.
//  • Old or short page addresses (/p/teddy, /c/soft-toys, /pages/…html, /track…) get a permanent redirect to the clean
//    address, by the rules in public/assets/js/addresses.js (shared with the backend and the admin panel).
//  • Every other page (/, /shop, /product/…, /checkout, /account…) is drawn by the Next.js storefront (src/app),
//    built for Cloudflare by OpenNext (.open-next/worker.js). Its pages read shop data by calling the Express app
//    directly inside this Worker (globalThis.__zkBackend), with the same request's database connections.
//  • PostgreSQL is reached through Hyperdrive (binding HYPERDRIVE), uploaded photos are stored in R2 (binding UPLOADS).
//  • A Cron Trigger runs the hourly jobs (cancel unpaid online orders after 24 h, remove expired sessions).
import { httpServerHandler } from 'cloudflare:node';
import platform from '../backend/platform.js';
import backend from '../backend/app.js';
import db from '../backend/db/index.js';
import ADDR from '../public/assets/js/addresses.js';
import nextWorker from '../.open-next/worker.js';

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
const expressHandler = httpServerHandler(app.listen(8080));

// Paths answered by the Express backend
const BACKEND = /^\/(api|pay|uploads|media|admin)(\/|$)|^\/(healthz|sitemap\.xml|robots\.txt)$/;

// Content Security Policy for storefront pages. Each page gets a fresh random "nonce": only the page's own scripts
// (which Next.js marks with it) may run – no other inline script. The admin panel and static files keep the policy in
// public/_headers (script-src 'self', no inline scripts at all).
function newNonce() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b));
}
const csp = (nonce) => [
  "default-src 'self'", "base-uri 'self'", "font-src 'self' data:",
  "form-action 'self' https://ipg1.apps.net.pk https://ipguat.apps.net.pk", "frame-ancestors 'none'",
  "img-src 'self' data: blob: https:", "frame-src https://www.youtube-nocookie.com", "media-src 'self' https:",
  "object-src 'none'", `script-src 'self' 'nonce-${nonce}'`, "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'", "connect-src 'self'", 'upgrade-insecure-requests',
].join(';');
// The same protective headers the backend (helmet) and public/_headers send
const SECURITY_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Origin-Agent-Cluster': '?1',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=15552000',
  'X-Content-Type-Options': 'nosniff',
  'X-DNS-Prefetch-Control': 'off',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'X-XSS-Protection': '0',
};

// The real protocol and visitor IP for Express (secure cookies, rate limits). Any X-Forwarded-* sent by the visitor
// is replaced, so it cannot be faked (CF-Connecting-IP is always set by Cloudflare).
function forwarded(request) {
  const url = new URL(request.url);
  const headers = new Headers(request.headers);
  headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''));
  headers.set('X-Forwarded-For', request.headers.get('CF-Connecting-IP') || '127.0.0.1');
  return new Request(request, { headers });
}

// In-process bridge used by the storefront's server code (src/lib/server-api.ts): runs an API request through the
// Express app inside the current request (same database connections, same visitor IP for rate limits).
globalThis.__zkBackend = async (path, init = {}) => {
  const store = platform.context.getStore();
  if (!store || !store.cf) throw new Error('backend bridge used outside a request');
  const { env, ctx, origin, ip } = store.cf;
  const headers = new Headers(init.headers || {});
  headers.set('X-Forwarded-For', ip);
  headers.set('X-Forwarded-Proto', new URL(origin).protocol.replace(':', ''));
  return expressHandler.fetch(new Request(new URL(path, origin), { ...init, headers }), env, ctx);
};

// Old or short store addresses → permanent redirect to the clean one (order pages: temporary, they carry a private
// link code). The same rule as backend/routes/site.routes.js used before the storefront moved to Next.js.
function oldAddressRedirect(url) {
  if (url.pathname.startsWith('/_next/')) return null;
  const at = ADDR.parse(url.pathname + url.search);
  if (!at) return null;
  const cleanUrl = ADDR.clean(at.file, at.params);
  if (!cleanUrl) return null;
  const cleanPath = cleanUrl.split('?')[0];
  let decoded = url.pathname;
  try { decoded = decodeURIComponent(url.pathname); } catch (e) { /* keep as is */ }
  let cleanDecoded = cleanPath;
  try { cleanDecoded = decodeURIComponent(cleanPath); } catch (e) { /* keep as is */ }
  if (url.pathname === cleanPath || decoded === cleanDecoded) return null;
  return new Response(null, {
    status: at.file === 'pages/order.html' ? 302 : 301,
    headers: { Location: cleanUrl + (url.hash || ''), 'Cache-Control': at.file === 'pages/order.html' ? 'no-store' : 'public, max-age=3600' },
  });
}

async function storefront(request, env, ctx, url) {
  const nonce = newNonce();
  const headers = new Headers(request.headers);
  headers.set('content-security-policy', csp(nonce)); // Next.js reads the nonce from this request header
  headers.set('X-Forwarded-For', request.headers.get('CF-Connecting-IP') || '127.0.0.1');
  const req = new Request(request, { headers });
  return db.runWithRequestDb(async () => {
    await firstAdmin();
    const store = platform.context.getStore();
    store.cf = { env, ctx, origin: url.origin, ip: request.headers.get('CF-Connecting-IP') || '127.0.0.1' };
    const res = await nextWorker.fetch(req, env, ctx);
    const out = new Headers(res.headers);
    if ((out.get('content-type') || '').includes('text/html')) {
      out.set('Content-Security-Policy', csp(nonce));
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.set(k, v);
    }
    out.delete('x-powered-by');
    if (!res.body) return new Response(null, { status: res.status, statusText: res.statusText, headers: out });
    // Keep this request's database connections open until the page has been sent completely (pages are streamed).
    let done;
    store.pending.push(new Promise((resolve) => { done = resolve; }));
    const reader = res.body.getReader();
    const body = new ReadableStream({
      async pull(controller) {
        try {
          const r = await reader.read();
          if (r.done) { controller.close(); done(); } else controller.enqueue(r.value);
        } catch (e) { done(); controller.error(e); }
      },
      cancel(reason) { done(); return reader.cancel(reason); },
    });
    return new Response(body, { status: res.status, statusText: res.statusText, headers: out });
  }, ctx);
}

export default {
  async fetch(request, env, ctx) {
    platform.bindings = env;
    const url = new URL(request.url);
    if (BACKEND.test(url.pathname)) {
      return db.runWithRequestDb(async () => { await firstAdmin(); return expressHandler.fetch(forwarded(request), env, ctx); }, ctx);
    }
    if (request.method === 'GET' || request.method === 'HEAD') {
      const redirect = oldAddressRedirect(url);
      if (redirect) return redirect;
    }
    return storefront(request, env, ctx, url);
  },

  // Cron Trigger (wrangler.jsonc → triggers.crons)
  async scheduled(event, env, ctx) {
    platform.bindings = env;
    ctx.waitUntil(db.runWithRequestDb(() => runScheduledJobs(), null));
  },
};
