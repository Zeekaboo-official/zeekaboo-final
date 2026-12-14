// Saving uploaded images.
//
// Where files are stored (STORAGE_DRIVER):
//   r2        → Cloudflare R2 bucket (binding UPLOADS in wrangler.jsonc), served at /uploads/…   ← default on Cloudflare
//   database  → the PostgreSQL "media" table, served at /media/…
//   local     → files in UPLOAD_DIR on the server's disk, served at /uploads/…                  ← Node.js server only
//
// How images are checked and resized:
//   Node.js server     → sharp: opened, checked, resized and re-encoded as WebP (large 1200 px, small 480 px).
//   Cloudflare Workers → sharp cannot run there. With the IMAGES binding (Cloudflare Images) the image is checked and
//                        resized/re-encoded as WebP the same way. Without it, the file type and size are checked from
//                        its bytes and the original file is stored as it is (no resizing).
const config = require('../config');
const platform = require('../platform');
const { token } = require('../utils/helpers');
const { sniff } = require('../utils/image-sniff');
const { query } = require('../db');
const { HttpError } = require('../utils/errors');

const BAD_IMAGE = 'That file could not be read as an image (it may be damaged or too small).';

// ---------- storage drivers ----------
function driver() {
  const d = config.storage.driver;
  if (platform.isWorkers && d === 'local') return platform.bindings.UPLOADS ? 'r2' : 'database';
  return d;
}

async function put(key, buffer, contentType) {
  const d = driver();
  if (d === 'database') {
    await query('INSERT INTO media(name, mime, data) VALUES ($1,$2,$3)', [key, contentType, buffer]);
    return `/media/${key}`;
  }
  if (d === 'r2') {
    const bucket = platform.bindings.UPLOADS;
    if (!bucket) throw new Error('STORAGE_DRIVER=r2 needs the UPLOADS R2 bucket binding');
    await bucket.put(key, buffer, { httpMetadata: { contentType, cacheControl: 'public, max-age=31536000, immutable' } });
    return `/uploads/${key}`;
  }
  const fs = require('fs');
  const path = require('path');
  const file = path.join(config.storage.localDir, key);
  if (!file.startsWith(config.storage.localDir + path.sep)) throw new Error('Bad storage key');
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  await fs.promises.writeFile(file, buffer);
  return `/uploads/${key}`;
}

async function remove(key) {
  if (!key) return;
  try {
    const d = driver();
    if (d === 'database') await query('DELETE FROM media WHERE name=$1', [key]);
    else if (d === 'r2') await platform.bindings.UPLOADS.delete(key);
    else {
      const fs = require('fs');
      const path = require('path');
      const file = path.join(config.storage.localDir, key);
      if (file.startsWith(config.storage.localDir + path.sep)) await fs.promises.unlink(file).catch(() => {});
    }
  } catch (e) { console.error('Storage delete failed', key, e.message); }
}

// ---------- image processing ----------
// Node.js: sharp
async function sharpOpen(buffer) {
  const sharp = require('sharp');
  try {
    const img = sharp(buffer, { failOn: 'error', limitInputPixels: 50_000_000 }).rotate();
    const meta = await img.metadata();
    if (!meta.width || meta.width < 50 || meta.height < 50) throw new Error('too small');
    return img;
  } catch (e) { throw new HttpError(BAD_IMAGE); }
}

// Cloudflare Workers: check the bytes; resize with the Cloudflare Images binding when it is configured
function checkBytes(buffer) {
  const info = sniff(buffer);
  if (!info || info.width < 50 || info.height < 50 || info.width * info.height > 50_000_000) throw new HttpError(BAD_IMAGE);
  return info;
}
async function cfTransform(buffer, size, format, quality) {
  const images = platform.bindings.IMAGES;
  const stream = new Blob([buffer]).stream();
  const out = await images.input(stream).transform({ width: size, height: size, fit: 'scale-down' }).output({ format, quality });
  return Buffer.from(await out.response().arrayBuffer());
}

// One photo → large (max 1200 px) and small (max 480 px) copies.
async function saveImage(buffer, folder = 'products') {
  const base = `${folder}/${Date.now().toString(36)}-${token(6)}`;
  if (!platform.isWorkers) {
    const img = await sharpOpen(buffer);
    const large = await img.clone().resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    const small = await img.clone().resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    return { large: await put(`${base}-l.webp`, large, 'image/webp'), small: await put(`${base}-s.webp`, small, 'image/webp'), key: base };
  }
  const info = checkBytes(buffer);
  if (platform.bindings.IMAGES) {
    let large; let small;
    try {
      large = await cfTransform(buffer, 1200, 'image/webp', 82);
      small = await cfTransform(buffer, 480, 'image/webp', 78);
    } catch (e) {
      // The bytes were already checked to be a real image, so this is the image service (e.g. Images not enabled on the account)
      console.error('Cloudflare Images could not resize the photo, storing it as uploaded:', e.message);
    }
    if (large && small) return { large: await put(`${base}-l.webp`, large, 'image/webp'), small: await put(`${base}-s.webp`, small, 'image/webp'), key: base };
  }
  // No image service: keep the original file (one copy used for both sizes)
  const url = await put(`${base}-l.${info.ext}`, buffer, info.mime);
  return { large: url, small: url, key: base };
}

function deleteImage(key) {
  return platform.background(deleteFiles(key)); // may run after the response
}
async function deleteFiles(key) {
  if (!key) return;
  for (const ext of ['webp', 'jpg', 'png', 'gif']) {
    if (ext !== 'webp' && !platform.isWorkers) continue; // Node.js always stores WebP
    await remove(`${key}-l.${ext}`);
    if (ext === 'webp') await remove(`${key}-s.${ext}`);
  }
}

// Payment screenshots: shrink and re-encode as JPEG where possible (kept private in the database)
async function processProof(buffer) {
  if (!platform.isWorkers) {
    const img = await sharpOpen(buffer);
    const out = await img.resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();
    return { data: out, mime: 'image/jpeg' };
  }
  const info = checkBytes(buffer);
  if (platform.bindings.IMAGES) {
    try { return { data: await cfTransform(buffer, 1400, 'image/jpeg', 80), mime: 'image/jpeg' }; } catch (e) { console.error('Cloudflare Images could not shrink the screenshot, storing it as uploaded:', e.message); }
  }
  return { data: Buffer.from(buffer), mime: info.mime };
}

// Reads a file stored in R2 (for GET /uploads/…)
async function getR2(key) {
  const bucket = platform.bindings.UPLOADS;
  return bucket ? bucket.get(key) : null;
}

module.exports = { saveImage, deleteImage, processProof, getR2, driver };
