// Security headers (helmet) and cross-site request protection (CSRF).
const helmet = require('helmet');
const config = require('../config');

const PAYFAST_HOSTS = ['https://ipg1.apps.net.pk', 'https://ipguat.apps.net.pk'];

const headers = helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      'style-src': ["'self'", "'unsafe-inline'"], // the existing design uses style="" attributes
      'font-src': ["'self'", 'data:'],
      // https: pictures = video posters added in Admin → Settings → Videos (and YouTube thumbnails)
      'img-src': ["'self'", 'data:', 'blob:', 'https:'],
      // home page videos: YouTube player (privacy mode) and .mp4 links
      'frame-src': ['https://www.youtube-nocookie.com'],
      'media-src': ["'self'", 'https:'],
      'connect-src': ["'self'"],
      'form-action': ["'self'", ...PAYFAST_HOSTS, ...(config.payfast.baseUrlOverride ? [config.payfast.baseUrlOverride] : [])],
      'frame-ancestors': ["'none'"],
      'object-src': ["'none'"],
      'upgrade-insecure-requests': config.isProd ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
  strictTransportSecurity: config.isProd ? { maxAge: 15552000, includeSubDomains: false } : false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
});

// CSRF protection for the JSON API: every request that changes something must
//  1) carry the X-Requested-With header our own pages send (other websites cannot add it without our permission), and
//  2) if the browser sends an Origin header, it must be this website.
// Session cookies are also SameSite=Lax. The payment gateway callbacks (/pay/…) are checked by signature instead.
function csrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const xrw = req.get('X-Requested-With');
  if (xrw !== 'zeekaboo' && xrw !== 'zeekaboo-admin') return res.status(403).json({ error: 'Forbidden' });
  const origin = req.get('Origin');
  if (origin) {
    let ok = false;
    try { const o = new URL(origin); ok = o.host === req.get('host') || origin === config.baseUrl; } catch (e) { ok = false; }
    if (!ok) return res.status(403).json({ error: 'Forbidden' });
  }
  next();
}

module.exports = { headers, csrf };
