// Last stop for every error: users get a short, safe message; details go to the server log only.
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
  console.error(new Date().toISOString(), req.method, req.originalUrl, err);
  if (isApi) return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  res.status(500).send('Something went wrong. Please try again.');
}

module.exports = { errorHandler };
