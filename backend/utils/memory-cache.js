// Shop data kept in the Worker's memory – used for /api/boot.js and /api/home (backend/controllers/store.controller.js).
// The start-up data (/api/boot.js) and the home page data (/api/home) are the same for every visitor, so a copy is kept
// in memory instead of reading the database on every page view.
//
// IMPORTANT (fix of 16 Dec 2026): only finished, plain data is shared between visitors – never a promise of data that
// is still being loaded. On Cloudflare Workers every request has its own database connection and its own lifetime;
// a promise started by one visitor's request belongs to that request. When that visitor closed the page early, the
// request was cancelled and the shared promise was left broken for good, so every later home page visit failed with
// "Something went wrong" (500 on /api/home) until Cloudflare restarted the Worker. Now each request loads with its own
// connection, and nothing can be left half-finished for other visitors.
//   • copy younger than `fresh`  → sent as it is
//   • older, up to `keep`        → sent at once, and this request refreshes it in the background (at most one
//                                  refresh every 15 s per Worker – a time stamp, not a shared promise)
//   • older / none               → loaded now by this request
//   • loading fails              → the last good copy (up to 1 hour old) is sent instead of an error page, and the
//                                  problem is written to the log
const platform = require('../platform');
module.exports = function memoryCache(name, load, { fresh = 20000, keep = 300000, rescue = 3600000 } = {}) {
  let data = null; let at = 0; let refreshAt = 0;
  const save = (d) => { data = d; at = Date.now(); return d; };
  return {
    async get() {
      const age = Date.now() - at;
      if (data && age < fresh) return data;
      if (data && age < keep) {
        if (Date.now() - refreshAt > 15000) {
          refreshAt = Date.now();
          platform.background(load().then(save).catch((e) => console.error(`[cache] ${name} refresh failed (old copy kept):`, e && (e.stack || e.message))));
        }
        return data;
      }
      try { return save(await load()); } catch (e) {
        if (data && age < rescue) { console.error(`[cache] ${name} could not be loaded – sending the copy from ${Math.round(age / 1000)} s ago:`, e && (e.stack || e.message)); return data; }
        throw e;
      }
    },
    clear() { data = null; at = 0; refreshAt = 0; },
  };
};
