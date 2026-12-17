// npm run catalog:photos -- <folder> [--credits credits.csv]
//
// Adds YOUR photos of the starter-catalogue toys (database/catalog) to the website files:
//   • Name each photo after the toy's SKU: ZKC-BT-01.jpg is the main photo, ZKC-BT-01-2.jpg, ZKC-BT-01-3.png … the
//     next ones (up to 8 per toy). JPG, PNG or WebP. The SKUs are in database/catalog/photos-needed.csv.
//   • Each photo is checked (must be a real image, at least 600 px on its short side), straightened (phone rotation),
//     cropped to a square from its centre and saved as WebP in two sizes: 480 px (lists) and 1200 px (product page),
//     in public/assets/catalog/. EXIF data (camera, location) is removed.
//   • database/catalog/images.json is updated (alt text from the toy's name; optional credit / licence line from a
//     credits.csv with columns file,credit – needed for photos you did not take yourself).
//   • Then run `npm run catalog:build`: catalog.sql now also adds these photos (only to toys that have none yet).
// Photos for products added in the admin panel are uploaded there instead (Admin → Products → Import → photos by SKU).
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const catalog = require('../database/catalog');

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--'));
const creditsFile = args.includes('--credits') ? args[args.indexOf('--credits') + 1] : null;
if (!dir || !fs.existsSync(dir)) { console.error('Usage: npm run catalog:photos -- <folder with photos named by SKU> [--credits credits.csv]'); process.exit(1); }

const OUT = path.join(__dirname, '..', 'public', 'assets', 'catalog');
const LIST = path.join(__dirname, '..', 'database', 'catalog', 'images.json');
const MIN = 600;
const bySku = new Map(catalog.records().map((p) => [p.sku.toLowerCase(), p]));
const credits = new Map();
if (creditsFile) {
  for (const line of fs.readFileSync(creditsFile, 'utf8').split(/\r?\n/).slice(1)) {
    const m = line.match(/^"?([^",]+)"?,(.*)$/); if (m) credits.set(m[1].trim().toLowerCase(), m[2].trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const data = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : { products: {} };
  const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
  const found = new Map(); const skipped = [];
  for (const f of files) {
    const base = f.replace(/\.[a-z]+$/i, '');
    const m = base.match(/^(ZKC-[A-Z]{2}-\d{2})(?:[-_ ](\d{1,2}))?$/i);
    const p = m && bySku.get(m[1].toLowerCase());
    if (!p) { skipped.push(`${f}: no starter-catalogue toy has this SKU`); continue; }
    const n = m[2] ? Number(m[2]) : 1;
    if (n < 1 || n > 8) { skipped.push(`${f}: photo number must be 1 to 8`); continue; }
    try {
      const img = sharp(path.join(dir, f), { failOn: 'error' }).rotate();
      const meta = await img.metadata();
      const w = meta.autoOrient ? meta.autoOrient.width : meta.width; const h = meta.autoOrient ? meta.autoOrient.height : meta.height;
      if (Math.min(w, h) < MIN) { skipped.push(`${f}: too small (${w}×${h}); at least ${MIN} px on the short side`); continue; }
      const name = `${p.sku.toLowerCase()}-${n}`;
      for (const [size, q] of [[480, 78], [1200, 82]]) {
        await sharp(path.join(dir, f)).rotate().resize(size, size, { fit: 'cover', position: 'attention' }).webp({ quality: q }).toFile(path.join(OUT, `${name}-${size}.webp`));
      }
      if (!found.has(p.sku)) found.set(p.sku, []);
      found.get(p.sku).push({ n, small: `/assets/catalog/${name}-480.webp`, large: `/assets/catalog/${name}-1200.webp`, alt: n === 1 ? p.name : `${p.name} – photo ${n}`, credit: credits.get(f.toLowerCase()) || '' });
    } catch (e) { skipped.push(`${f}: not a readable photo (${e.message})`); }
  }
  for (const [sku, list] of found) data.products[sku] = list.sort((a, b) => a.n - b.n).map(({ n, ...x }) => x); // eslint-disable-line no-unused-vars
  fs.writeFileSync(LIST, JSON.stringify(data, null, 2) + '\n');
  console.log(`Added photos for ${found.size} toys (${[...found.values()].reduce((s, l) => s + l.length, 0)} photos) to public/assets/catalog/.`);
  if (skipped.length) console.log('Skipped:\n  ' + skipped.join('\n  '));
  console.log('Next: npm run catalog:build (then commit public/assets/catalog and database/catalog).');
})();
