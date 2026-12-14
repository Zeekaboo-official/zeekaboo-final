// Where the backend is running, and per-request context:
//   "node"    – a normal Node.js server (npm run dev:node / npm run start:node, a VPS…)
//   "workers" – Cloudflare Workers (npm run dev / npm run deploy). The Worker entry (worker/index.js) fills in
//               `bindings` with the Cloudflare resources from wrangler.jsonc: HYPERDRIVE, UPLOADS (R2), IMAGES, ASSETS.
const { AsyncLocalStorage } = require('node:async_hooks');

const isWorkers = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';

// On Cloudflare each request has its own context: its database connections and the background tasks
// (emails, photo clean-up…) that must finish after the response has been sent.
const context = new AsyncLocalStorage();

// Lets work that is not awaited (sending an email, deleting an old photo…) finish after the response.
// Node.js: nothing to do. Cloudflare: the Worker waits for it (ctx.waitUntil) before closing the request.
function background(promise) {
  const store = context.getStore();
  if (store && store.pending) store.pending.push(Promise.resolve(promise).catch(() => {}));
  return promise;
}

module.exports = { runtime: isWorkers ? 'workers' : 'node', isWorkers, bindings: {}, context, background };
