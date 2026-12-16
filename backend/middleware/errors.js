// Last stop for every error: users get a short, safe message; details go to the server log only.
// Every unexpected error gets a reference (Cloudflare's Ray ID when there is one, otherwise a short random code). The
// customer sees "Error reference: …" and the same reference is at the start of the log line, so the exact error can
// be found in Cloudflare → Workers → zeekaboo-final → Logs by searching for it.
const multer = require('multer');
const config = require('../config');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const isApi = req.path.startsWith('/api');
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? `Photo is too large (max ${config.storage.maxFileMb} MB).` : err.code === 'LIMIT_FILE_COUNT' ? 'Too many files at once.' : 'Upload failed.';
    return res.status(400).json({ error: msg });
  }
  if (err && err.expose) return isApi ? res.status(err.status || 400).json(err.fields ? { error: err.message, fields: err.fields } : { error: err.message }) : res.status(err.status || 400).send(err.message);
  if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
  if (err && err.status === 404 && !isApi) return res.status(404).end(); // e.g. a deleted photo under /uploads
  if (err && err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' });
  const ref = String(req.get('cf-ray') || Math.random().toString(36).slice(2, 10)).split('-')[0];
  // the full error text, its code (e.g. PostgreSQL error codes such as 42P01 or ECONNREFUSED) and where it happened
  const detail = err ? `${err.name || 'Error'}: ${err.message || '(no message)'}${err.code ? ` [code ${err.code}]` : ''}\n${err.stack || ''}` : String(err);
  console.error(`[error ${ref}] ${req.method} ${req.originalUrl} – ${detail}`);
  res.set('Cache-Control', 'no-store');
  if (isApi) return res.status(500).json({ error: 'Sorry, something went wrong on our side. Please try again in a moment.', ref });
  res.status(500).send(`Sorry, something went wrong on our side. Please try again in a moment. (Error reference: ${ref})`);
}

module.exports = { errorHandler };
