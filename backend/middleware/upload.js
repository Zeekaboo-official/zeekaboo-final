// Receives uploaded images in memory (they are checked and re-encoded by services/storage.js before saving).
const multer = require('multer');
const config = require('../config');
const { HttpError } = require('../utils/errors');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const images = (maxFiles = 8) => multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.storage.maxFileMb * 1024 * 1024, files: maxFiles, fields: 20 },
  fileFilter(req, file, cb) {
    if (!ALLOWED.includes(file.mimetype)) return cb(new HttpError(`"${file.originalname}" is not a JPG, PNG, WebP or GIF image.`));
    cb(null, true);
  },
});

module.exports = { images, ALLOWED };
