// Admin: products and their photos.
const { query, tx, json } = require('../../db');
const { getSettings } = require('../../services/settings');
const storage = require('../../services/storage');
const inventory = require('../../services/inventory');
const catalog = require('../../services/catalog');
const { PRODUCT_COLS, shape, withImages } = catalog;
const { slugify, str, int } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

const ARTS = ['bear', 'bunny', 'rattle', 'blocks', 'car', 'robot', 'pot', 'kit', 'puzzle', 'dice', 'duck', 'train', 'scooter', 'ball', 'gift', 'crayons', 'drum', 'guitar', 'piano', 'dino', 'doll', 'kite', 'plane', 'flask', 'palette', 'house', 'cube', 'star', 'xylo', 'dog', 'mic'];
const COLORS = ['pink', 'gold', 'teal', 'sky', 'mint', 'lav'];
const BADGES = ['', 'New', 'Sale', 'Best seller', 'Gift idea'];

function productInput(b) {
  const name = str(b.name, 140);
  if (name.length < 2) throw new HttpError('Product name is required.');
  const price = int(b.price, -1);
  if (price < 0 || price > 10000000) throw new HttpError('Enter a valid price.');
  const compare = b.compare_at === '' || b.compare_at == null ? null : int(b.compare_at, -1);
  if (compare !== null && (compare < 0 || compare > 10000000)) throw new HttpError('Enter a valid "was" price.');
  if (compare !== null && compare <= price) throw new HttpError('"Was price" must be higher than the price (or leave it empty).');
  const stock = int(b.stock, 0);
  if (stock < 0 || stock > 1000000) throw new HttpError('Enter a valid stock number.');
  const ages = (Array.isArray(b.ages) ? b.ages : String(b.ages || '').split(',')).map((a) => str(a, 6)).filter((a) => ['0-2', '3-5', '6-8', '9+'].includes(a));
  return {
    name, slug: slugify(b.slug || name), description: str(b.description, 4000),
    category_id: b.category_id ? int(b.category_id) : null, ages: [...new Set(ages)], price, compare_at: compare, stock,
    sku: str(b.sku, 60), badge: BADGES.includes(b.badge) ? b.badge : '',
    featured: Boolean(b.featured), active: b.active === undefined ? true : Boolean(b.active),
    art: ARTS.includes(b.art) ? b.art : 'blocks', color: COLORS.includes(b.color) ? b.color : 'pink',
    // version 6 fields (saved once database/migrations/009_catalog_v6.sql has been run)
    brand_id: b.brand_id ? int(b.brand_id) : null,
    subcategory: str(b.subcategory, 80),
    features: lines(b.features, 12, 160),
    specs: specPairs(b.specs),
    tags: lines(b.tags, 30, 40, /[,\n]/).join(', ').slice(0, 400),
    seo_title: str(b.seo_title, 160), seo_description: str(b.seo_description, 320),
  };
}

// "One per line" text or a list → clean list
function lines(v, max, len, split = /\n/) {
  const list = Array.isArray(v) ? v : String(v || '').split(split);
  return list.map((x) => str(x, len)).filter(Boolean).slice(0, max);
}
// Specifications: [[label, value]…] or "Label: value" lines
function specPairs(v) {
  const list = Array.isArray(v) ? v : String(v || '').split('\n').map((l) => { const i = l.indexOf(':'); return i > 0 ? [l.slice(0, i), l.slice(i + 1)] : null; });
  return list.filter((x) => Array.isArray(x) && x.length === 2).map(([a, b]) => [str(a, 60), str(b, 200)]).filter(([a, b]) => a && b).slice(0, 20);
}
const V6_SET = 'brand_id=$NEXT0, subcategory=$NEXT1, features=$NEXT2, specs=$NEXT3, tags=$NEXT4, seo_title=$NEXT5, seo_description=$NEXT6';
const v6Values = (p) => [p.brand_id, p.subcategory, JSON.stringify(p.features), JSON.stringify(p.specs), p.tags, p.seo_title, p.seo_description];
// saves the version 6 fields of product id (no-op before migration 009)
async function saveV6(c, id, p) {
  if (!(await catalog.features()).v6) return;
  const set = V6_SET.replace(/\$NEXT(\d)/g, (m, n) => '$' + (Number(n) + 2));
  await c.query(`UPDATE products SET ${set} WHERE id=$1`, [id, ...v6Values(p)]);
}

async function uniqueSlug(slug, exceptId = 0) {
  let s = slug; let i = 2;
  while ((await query('SELECT 1 FROM products WHERE slug=$1 AND id<>$2', [s, exceptId])).rows.length) s = `${slug}-${i++}`;
  return s;
}
async function checkCategory(id) {
  if (id && !(await query('SELECT 1 FROM categories WHERE id=$1', [id])).rows.length) throw new HttpError('That category does not exist.');
}
async function checkBrand(id) {
  if (id && (!(await catalog.features()).v6 || !(await query('SELECT 1 FROM brands WHERE id=$1', [id])).rows.length)) throw new HttpError('That brand does not exist.');
}
const full = (p) => ({ ...shape(p, true), active: p.active, sku: p.sku, category_id: p.category_id, brand_id: p.brand_id || null, tags: p.tags || '' });

exports.list = async (req, res) => {
  const params = []; const where = [];
  if (req.query.q) { params.push(`%${str(req.query.q, 80).replace(/[%_\\]/g, (m) => '\\' + m)}%`); where.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length})`); }
  if (req.query.cat) { params.push(int(req.query.cat)); where.push(`p.category_id = $${params.length}`); }
  if (req.query.stock === 'low') { params.push((await getSettings()).lowStockAlert); where.push(`p.stock <= $${params.length}`); }
  if (req.query.status === 'active') where.push('p.active = TRUE');
  if (req.query.status === 'hidden') where.push('p.active = FALSE');
  const sel = await catalog.cols();
  if (req.query.brand && sel.f.v6) { params.push(int(req.query.brand)); where.push(`p.brand_id = $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, int(req.query.page, 1)); const limit = 50;
  const [rows, count] = await Promise.all([
    query(`SELECT ${sel.select} ${sel.from} ${w} ORDER BY p.id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
    query(`SELECT COUNT(*) AS n FROM products p ${w}`, params),
  ]);
  res.json({ items: (await withImages(rows.rows)).map(full), total: count.rows[0].n, page, limit });
};

exports.get = async (req, res) => {
  const sel = await catalog.cols();
  const r = await query(`SELECT ${sel.select} ${sel.from} WHERE p.id=$1`, [int(req.params.id)]);
  if (!r.rows[0]) throw new HttpError('Product not found', 404);
  res.json(full((await withImages(r.rows))[0]));
};

exports.create = async (req, res) => {
  const p = productInput(req.body);
  await checkCategory(p.category_id);
  await checkBrand(p.brand_id);
  p.slug = await uniqueSlug(p.slug);
  const id = await tx(async (c) => {
    const r = await c.query(`INSERT INTO products(name, slug, description, category_id, ages, price, compare_at, stock, sku, badge, featured, active, art, color)
      VALUES ($1,$2,$3,$4,$5,$6,$7,0,$8,$9,$10,$11,$12,$13) RETURNING id`,
    [p.name, p.slug, p.description, p.category_id, JSON.stringify(p.ages), p.price, p.compare_at, p.sku, p.badge, p.featured, p.active, p.art, p.color]);
    await saveV6(c, r.insertId, p);
    if (p.stock) await inventory.adjust(c, r.insertId, p.stock, 'initial', { adminId: req.admin.id, note: 'Opening stock' });
    return r.insertId;
  });
  res.status(201).json({ id, slug: p.slug });
};

exports.update = async (req, res) => {
  const id = int(req.params.id);
  const p = productInput(req.body);
  await checkCategory(p.category_id);
  await checkBrand(p.brand_id);
  p.slug = await uniqueSlug(p.slug, id);
  await tx(async (c) => {
    const r = await c.query(`UPDATE products SET name=$2, slug=$3, description=$4, category_id=$5, ages=$6, price=$7, compare_at=$8, sku=$9,
      badge=$10, featured=$11, active=$12, art=$13, color=$14, updated_at=NOW() WHERE id=$1`,
    [id, p.name, p.slug, p.description, p.category_id, JSON.stringify(p.ages), p.price, p.compare_at, p.sku, p.badge, p.featured, p.active, p.art, p.color]);
    if (!r.rowCount) throw new HttpError('Product not found', 404);
    await saveV6(c, id, p);
    await inventory.setStock(c, id, p.stock, { adminId: req.admin.id, note: 'Changed on product page' });
  });
  res.json({ ok: true, slug: p.slug });
};

// Quick changes from the product list: stock box, show/hide switch, price
exports.patch = async (req, res) => {
  const id = int(req.params.id);
  await tx(async (c) => {
    if (!(await c.query('SELECT 1 FROM products WHERE id=$1', [id])).rows.length) throw new HttpError('Product not found', 404);
    if (req.body.stock !== undefined) {
      const stock = int(req.body.stock, -1);
      if (stock < 0) throw new HttpError('Enter a valid stock number.');
      await inventory.setStock(c, id, stock, { adminId: req.admin.id, note: 'Changed in product list' });
    }
    if (req.body.active !== undefined) await c.query('UPDATE products SET active=$2, updated_at=NOW() WHERE id=$1', [id, Boolean(req.body.active)]);
    if (req.body.price !== undefined) {
      const price = int(req.body.price, -1);
      if (price < 0) throw new HttpError('Enter a valid price.');
      await c.query('UPDATE products SET price=$2, updated_at=NOW() WHERE id=$1', [id, price]);
    }
  });
  res.json({ ok: true });
};

// A toy that is in orders is not deleted unless asked twice (force=1): hiding it keeps it out of the shop while its
// orders keep their link to it. Order lines always keep their own copy of the name and price.
exports.remove = async (req, res) => {
  const id = int(req.params.id);
  const inOrders = (await query('SELECT COUNT(DISTINCT order_id)::int AS n FROM order_items WHERE product_id=$1', [id])).rows[0].n;
  if (inOrders > 0 && req.query.force !== '1') {
    throw Object.assign(new HttpError(`This toy is in ${inOrders} order${inOrders === 1 ? '' : 's'}. Hide it instead (switch off "Show in shop"), or delete it anyway.`, 409), { inOrders });
  }
  const imgs = await query('SELECT storage_key FROM product_images WHERE product_id=$1', [id]);
  const r = await query('DELETE FROM products WHERE id=$1', [id]);
  if (!r.rowCount) throw new HttpError('Product not found', 404);
  for (const i of imgs.rows) storage.deleteImage(i.storage_key).catch(() => {});
  res.json({ ok: true });
};

exports.addImages = async (req, res) => {
  const id = int(req.params.id);
  if (!(await query('SELECT 1 FROM products WHERE id=$1', [id])).rows.length) throw new HttpError('Product not found', 404);
  const files = req.files || [];
  if (!files.length) throw new HttpError('Choose at least one photo.');
  const count = (await query('SELECT COUNT(*) AS n, COALESCE(MAX(position),0) AS m FROM product_images WHERE product_id=$1', [id])).rows[0];
  if (count.n + files.length > 12) throw new HttpError('A product can have up to 12 photos.');
  const added = [];
  for (const [i, f] of files.entries()) {
    const saved = await storage.saveImage(f.buffer, 'products');
    const r = await query('INSERT INTO product_images(product_id, small, large, storage_key, position) VALUES ($1,$2,$3,$4,$5) RETURNING id', [id, saved.small, saved.large, saved.key, count.m + i + 1]);
    added.push({ id: r.insertId, small: saved.small, large: saved.large });
  }
  res.status(201).json({ images: added });
};

// Replace one photo with a new file (keeps its place in the order)
exports.replaceImage = async (req, res) => {
  const pid = int(req.params.id); const iid = int(req.params.imageId);
  const old = (await query('SELECT storage_key FROM product_images WHERE id=$1 AND product_id=$2', [iid, pid])).rows[0];
  if (!old) throw new HttpError('Photo not found', 404);
  if (!req.file) throw new HttpError('Choose a photo.');
  const saved = await storage.saveImage(req.file.buffer, 'products');
  await query('UPDATE product_images SET small=$3, large=$4, storage_key=$5 WHERE id=$1 AND product_id=$2', [iid, pid, saved.small, saved.large, saved.key]);
  storage.deleteImage(old.storage_key).catch(() => {});
  res.json({ image: { id: iid, small: saved.small, large: saved.large } });
};

// Photo description for screen readers (and the credit line of openly licensed photos)
exports.imageText = async (req, res) => {
  if (!(await catalog.features()).v6) throw new HttpError('Photo descriptions need the database update database/migrations/009_catalog_v6.sql.', 409);
  const r = await query('UPDATE product_images SET alt=$3, credit=$4 WHERE id=$1 AND product_id=$2', [int(req.params.imageId), int(req.params.id), str(req.body.alt, 200), str(req.body.credit, 400)]);
  if (!r.rowCount) throw new HttpError('Photo not found', 404);
  res.json({ ok: true });
};

exports.orderImages = async (req, res) => {
  const id = int(req.params.id);
  const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).map((x) => int(x)).slice(0, 50);
  await tx(async (c) => { for (const [i, imgId] of ids.entries()) await c.query('UPDATE product_images SET position=$3 WHERE id=$1 AND product_id=$2', [imgId, id, i]); });
  res.json({ ok: true });
};

exports.deleteImage = async (req, res) => {
  const r = await query('SELECT storage_key FROM product_images WHERE id=$1 AND product_id=$2', [int(req.params.imageId), int(req.params.id)]);
  if (!r.rows[0]) throw new HttpError('Photo not found', 404);
  await query('DELETE FROM product_images WHERE id=$1 AND product_id=$2', [int(req.params.imageId), int(req.params.id)]);
  storage.deleteImage(r.rows[0].storage_key).catch(() => {});
  res.json({ ok: true });
};

// ---------- Many products at once: CSV import and photos matched by SKU (Admin → Products → Import) ----------
// The owner's own product list (from Excel / Google Sheets saved as CSV) is read in the browser and sent here in
// batches of up to 100 rows. Each row is checked with the same rules as the product form. A row whose SKU already
// exists updates that product (stock is set to the number in the file, logged in the stock history); other rows add
// new products. Nothing is ever deleted. With dryRun: true nothing is saved – the owner sees what would happen first.
const YES = (v) => /^(1|y|yes|true|on)$/i.test(String(v || '').trim());
exports.importRows = async (req, res) => {
  const rows = Array.isArray(req.body && req.body.rows) ? req.body.rows : [];
  const dryRun = Boolean(req.body && req.body.dryRun);
  if (!rows.length) throw new HttpError('The file has no product rows.');
  if (rows.length > 100) throw new HttpError('Send at most 100 rows at a time.');
  const cats = (await query('SELECT id, name, slug FROM categories')).rows;
  const sel = await catalog.cols();
  // brands by name or link name; a brand name that does not exist yet is added (Admin → Brands)
  const brandIds = new Map();
  const findBrand = async (v) => {
    const name = str(v, 100); const key = name.toLowerCase();
    if (!name || !sel.f.v6) return null;
    if (brandIds.has(key)) return brandIds.get(key);
    let b = (await query('SELECT id FROM brands WHERE LOWER(name)=$1 OR slug=$2 LIMIT 1', [key, slugify(name)])).rows[0];
    if (!b && !dryRun) b = (await query('INSERT INTO brands(name, slug) VALUES ($1,$2) ON CONFLICT (slug) DO UPDATE SET updated_at=brands.updated_at RETURNING id', [name, slugify(name)])).rows[0];
    brandIds.set(key, b ? b.id : null);
    return b ? b.id : null;
  };
  const findCat = (v) => { const k = String(v || '').trim().toLowerCase(); if (!k) return null; return cats.find((c) => c.slug === k || c.name.toLowerCase() === k) || undefined; };
  const seen = new Set(); const results = [];
  for (const [i, raw] of rows.entries()) {
    const line = int(raw._line, i + 2);
    try {
      const sku = str(raw.sku, 60);
      if (!sku) throw new HttpError('SKU is missing (every product needs its own SKU, so photos and later updates can find it).');
      if (seen.has(sku.toLowerCase())) throw new HttpError(`SKU ${sku} appears twice in the file.`);
      seen.add(sku.toLowerCase());
      const cat = findCat(raw.category);
      if (cat === undefined) throw new HttpError(`Category "${raw.category}" does not exist. Add it in Admin → Categories first, or use an existing category name.`);
      const old = (await query(`SELECT ${sel.select} ${sel.from} WHERE LOWER(p.sku)=LOWER($1) LIMIT 1`, [sku])).rows[0];
      const has = (k) => raw[k] !== undefined && String(raw[k]).trim() !== '';
      if (!old && !has('price')) throw new HttpError('Price is missing.');
      if (!old && !has('stock')) throw new HttpError('Stock is missing (enter 0 if you have none).');
      const p = productInput({
        name: has('name') ? raw.name : old && old.name, sku, description: has('description') ? raw.description : (old ? old.description : ''),
        category_id: cat ? cat.id : old ? old.category_id : null,
        price: has('price') ? String(raw.price).replace(/[^\d.]/g, '') : old.price,
        compare_at: has('was_price') ? String(raw.was_price).replace(/[^\d.]/g, '') : old ? old.compare_at : null,
        stock: has('stock') ? String(raw.stock).replace(/[^\d]/g, '') : old.stock,
        ages: has('ages') ? String(raw.ages).replace(/\s/g, '').split(/[,;/|]/) : old ? old.ages : [],
        badge: has('badge') ? String(raw.badge).trim() : old ? old.badge : '',
        featured: has('top_pick') ? YES(raw.top_pick) : old ? old.featured : false,
        active: has('show') ? YES(raw.show) : old ? old.active : true,
        art: old ? old.art : 'blocks', color: old ? old.color : COLORS[i % COLORS.length],
        slug: old ? old.slug : undefined,
        subcategory: has('subcategory') ? raw.subcategory : old ? old.subcategory : '',
        features: has('features') ? String(raw.features).split('|') : old ? json(old.features, []) : [],
        specs: has('specs') ? String(raw.specs).split('|').map((x) => { const k = x.indexOf(':'); return k > 0 ? [x.slice(0, k), x.slice(k + 1)] : null; }) : old ? json(old.specs, []) : [],
        tags: has('tags') ? raw.tags : old ? old.tags : '',
        seo_title: has('seo_title') ? raw.seo_title : old ? old.seo_title : '',
        seo_description: has('seo_description') ? raw.seo_description : old ? old.seo_description : '',
      });
      p.brand_id = has('brand') ? await findBrand(raw.brand) : old ? old.brand_id || null : null;
      if (has('ages') && !p.ages.length) throw new HttpError('Ages must be one or more of 0-2, 3-5, 6-8, 9+ (e.g. "3-5,6-8").');
      if (has('badge') && !BADGES.includes(String(raw.badge).trim())) throw new HttpError(`Badge must be empty or one of: ${BADGES.filter(Boolean).join(', ')}.`);
      if (dryRun) { results.push({ line, sku, action: old ? 'update' : 'create', name: p.name }); continue; }
      if (old) {
        await tx(async (c) => {
          await c.query(`UPDATE products SET name=$2, description=$3, category_id=$4, ages=$5, price=$6, compare_at=$7, badge=$8, featured=$9, active=$10, updated_at=NOW() WHERE id=$1`,
            [old.id, p.name, p.description, p.category_id, JSON.stringify(p.ages), p.price, p.compare_at, p.badge, p.featured, p.active]);
          await saveV6(c, old.id, p);
          if (has('stock')) await inventory.setStock(c, old.id, p.stock, { adminId: req.admin.id, note: 'CSV import' });
        });
        results.push({ line, sku, action: 'updated', id: old.id, name: p.name });
      } else {
        p.slug = await uniqueSlug(p.slug);
        const id = await tx(async (c) => {
          const r = await c.query(`INSERT INTO products(name, slug, description, category_id, ages, price, compare_at, stock, sku, badge, featured, active, art, color)
            VALUES ($1,$2,$3,$4,$5,$6,$7,0,$8,$9,$10,$11,$12,$13) RETURNING id`,
          [p.name, p.slug, p.description, p.category_id, JSON.stringify(p.ages), p.price, p.compare_at, p.sku, p.badge, p.featured, p.active, p.art, p.color]);
          await saveV6(c, r.insertId, p);
          if (p.stock) await inventory.adjust(c, r.insertId, p.stock, 'initial', { adminId: req.admin.id, note: 'Opening stock (CSV import)' });
          return r.insertId;
        });
        results.push({ line, sku, action: 'created', id, name: p.name });
      }
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      results.push({ line, sku: str(raw.sku, 60), action: 'error', message: e.message });
    }
  }
  res.json({ dryRun, results });
};

// Photos for many products: each file is named after the product's SKU – "ZK-101.jpg" is the first photo,
// "ZK-101-2.jpg", "ZK-101_3.webp"… the next ones (up to 12 photos per product). Files whose name matches no SKU are
// skipped and reported. Sent in small groups from the browser.
exports.imagesBySku = async (req, res) => {
  const files = req.files || [];
  if (!files.length) throw new HttpError('Choose at least one photo.');
  const results = [];
  for (const f of files) {
    const base = String(f.originalname || '').replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, '').trim();
    const m = base.match(/^(.*?)[-_ ](\d{1,2})$/);
    let product = (await query('SELECT id FROM products WHERE LOWER(sku)=LOWER($1) LIMIT 1', [base])).rows[0]; let n = 1;
    if (!product && m) { product = (await query('SELECT id FROM products WHERE LOWER(sku)=LOWER($1) LIMIT 1', [m[1]])).rows[0]; n = int(m[2], 1); }
    if (!product) { results.push({ file: f.originalname, ok: false, message: 'No product has this SKU' }); continue; }
    const count = (await query('SELECT COUNT(*)::int AS n FROM product_images WHERE product_id=$1', [product.id])).rows[0].n;
    if (count >= 12) { results.push({ file: f.originalname, ok: false, message: 'This product already has 12 photos' }); continue; }
    try {
      const saved = await storage.saveImage(f.buffer, 'products');
      // position from the number in the file name, so "-2" comes after the main photo
      await query('INSERT INTO product_images(product_id, small, large, storage_key, position) VALUES ($1,$2,$3,$4,$5)', [product.id, saved.small, saved.large, saved.key, n]);
      results.push({ file: f.originalname, ok: true, productId: product.id, position: n });
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      results.push({ file: f.originalname, ok: false, message: e.message });
    }
  }
  res.json({ results });
};
