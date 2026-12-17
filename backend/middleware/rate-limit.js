// Limits how often one visitor (IP address) can call sensitive endpoints.
const rateLimit = require('express-rate-limit');
const platform = require('../platform');

// Cloudflare Workers do not allow timers outside a request, which express-rate-limit's built-in memory store uses
// to clean up. This store does the same counting and cleans up as it goes. Counts are kept per Worker instance;
// for site-wide limits add a Cloudflare WAF rate-limiting rule as well (docs/CLOUDFLARE_DEPLOYMENT.md).
class WorkersMemoryStore {
  constructor() { this.hits = new Map(); this.localKeys = true; }
  init(options) { this.windowMs = options.windowMs; }
  sweep(now) { if (this.hits.size > 5000) for (const [k, v] of this.hits) if (v.resetTime.getTime() <= now) this.hits.delete(k); }
  async get(key) { const c = this.hits.get(key); return c && c.resetTime.getTime() > Date.now() ? { ...c } : undefined; }
  async increment(key) {
    const now = Date.now();
    let c = this.hits.get(key);
    if (!c || c.resetTime.getTime() <= now) { c = { totalHits: 0, resetTime: new Date(now + this.windowMs) }; this.hits.set(key, c); this.sweep(now); }
    c.totalHits++;
    return { ...c };
  }
  async decrement(key) { const c = this.hits.get(key); if (c && c.totalHits > 0) c.totalHits--; }
  async resetKey(key) { this.hits.delete(key); }
}

const limiter = (limit, windowMin = 15, message = 'Too many requests. Please try again in a few minutes.') => rateLimit({
  windowMs: windowMin * 60000, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: message },
  ...(platform.isWorkers ? { store: new WorkersMemoryStore() } : {}),
});

module.exports = {
  limiter,
  login: limiter(10, 15, 'Too many login attempts. Please try again in 15 minutes.'),
  register: limiter(10, 60, 'Too many sign-ups from this connection. Please try again later.'),
  passwordReset: limiter(5, 60, 'Too many reset requests. Please try again later.'),
  otpSend: limiter(10, 60, 'Too many codes asked for from this connection. Please try again later.'),
  otpVerify: limiter(20, 15, 'Too many tries. Please wait 15 minutes and ask for a new code.'),
  orders: limiter(20, 15),
  quote: limiter(300, 15),
  suggest: limiter(600, 15),
  wishlist: limiter(300, 15),
  track: limiter(30, 15),
  newsletter: limiter(10, 60, 'Too many sign-ups from this connection. Please try again later.'),
  reviews: limiter(3, 60, 'You have sent several reviews already. Thank you! Please try again later.'),
  contact: limiter(5, 60, 'You have sent several messages already. Please wait a while, or call us.'),
  uploads: limiter(30, 15),
  bulkUploads: limiter(400, 15, 'Too many photo uploads at once. Please wait a few minutes and continue – photos already uploaded are saved.'),
  api: limiter(1500, 15),
};
