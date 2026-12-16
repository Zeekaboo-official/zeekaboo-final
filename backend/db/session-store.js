// Keeps admin and customer login sessions in the PostgreSQL "sessions" table, so logins survive restarts and redeploys.
const session = require('express-session');
const { query } = require('./index');

class SessionStore extends session.Store {
  constructor() {
    super();
    // remove expired sessions once an hour (on Cloudflare this is done by the scheduled job in worker/index.js)
    if (!require('../platform').isWorkers) setInterval(() => { query('DELETE FROM sessions WHERE expire < NOW()').catch(() => {}); }, 3600 * 1000).unref();
  }

  expiry(sess) {
    const e = sess && sess.cookie && sess.cookie.expires ? new Date(sess.cookie.expires) : new Date(Date.now() + 24 * 3600 * 1000);
    return e;
  }

  // If the database cannot be reached for a moment, reading or extending a login session must not turn every page
  // into an error: the visitor is treated as logged out for that one request (the session itself is kept), and the
  // problem goes to the log. Saving a session (logging in) still reports its error.
  get(sid, cb) {
    query('SELECT sess FROM sessions WHERE sid=$1 AND expire > NOW()', [sid])
      .then((r) => { let s = null; try { s = r.rows[0] ? JSON.parse(r.rows[0].sess) : null; } catch (e) { s = null; } cb(null, s); })
      .catch((e) => { console.error('[session] could not read the login session (visitor treated as logged out for this request):', e && e.message); cb(null, null); });
  }

  set(sid, sess, cb) {
    query('INSERT INTO sessions(sid, sess, expire) VALUES ($1,$2,$3) ON CONFLICT (sid) DO UPDATE SET sess=EXCLUDED.sess, expire=EXCLUDED.expire',
      [sid, JSON.stringify(sess), this.expiry(sess)])
      .then(() => cb && cb(null)).catch((e) => cb && cb(e));
  }

  touch(sid, sess, cb) {
    query('UPDATE sessions SET expire=$2 WHERE sid=$1', [sid, this.expiry(sess)])
      .then(() => cb && cb(null)).catch((e) => { console.error('[session] could not extend the login session:', e && e.message); if (cb) cb(null); });
  }

  destroy(sid, cb) {
    query('DELETE FROM sessions WHERE sid=$1', [sid]).then(() => cb && cb(null)).catch((e) => cb && cb(e));
  }
}

module.exports = SessionStore;
