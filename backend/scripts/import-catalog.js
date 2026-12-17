// npm run catalog:import – adds the starter catalogue (database/catalog) to the database.
//
// Safe to run any number of times:
//   • A category is added only if no category has its link name yet (your existing categories are not changed).
//   • A toy is added only if no product has its SKU (ZKC-…) yet. Toys already there – including any you have since
//     edited in the admin panel – are left exactly as they are. Nothing is ever deleted.
//   • Photos are added only to catalogue toys that have no photos yet.
// Options:
//   --hidden    add the new toys hidden from the shop (switch them on in Admin → Products when you have checked them)
//   --dry-run   only report what would be added
// Needs DATABASE_URL (or DB_HOST…) in .env, and database/migrations/009_catalog_v6.sql applied (npm run migrate).
require('dotenv').config();
const { pool, tx, query } = require('../db');
const catalog = require('../../database/catalog');

const args = new Set(process.argv.slice(2));
const hidden = args.has('--hidden');
const dryRun = args.has('--dry-run');

async function main() {
  const errors = catalog.check();
  if (errors.length) throw new Error('The catalogue data has problems:\n  ' + errors.join('\n  '));
  const v6 = (await query("SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name='products' AND column_name='brand_id'")).rows.length > 0;
  if (!v6) throw new Error('Run the database update first: npm run migrate (or database/migrations/009_catalog_v6.sql in the Neon SQL Editor).');

  const report = { categories: 0, products: 0, skippedSlug: [], images: 0 };
  await tx(async (c) => {
    const catIds = new Map();
    for (const cat of catalog.categories()) {
      const have = (await c.query('SELECT id FROM categories WHERE slug=$1', [cat.slug])).rows[0];
      if (have) { catIds.set(cat.slug, have.id); continue; }
      report.categories++;
      if (dryRun) continue;
      const pos = (await c.query('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM categories')).rows[0].n;
      const r = await c.query("INSERT INTO categories(slug, name, description, art, color, extra_art, position, active) VALUES ($1,$2,$3,$4,$5,'[]',$6,TRUE) RETURNING id",
        [cat.slug, cat.name, cat.description, cat.art, cat.color, pos]);
      catIds.set(cat.slug, r.rows[0].id);
    }

    for (const p of catalog.records()) {
      let row = (await c.query('SELECT id FROM products WHERE LOWER(sku)=LOWER($1) LIMIT 1', [p.sku])).rows[0];
      if (!row) {
        if ((await c.query('SELECT 1 FROM products WHERE slug=$1', [p.slug])).rows.length) { report.skippedSlug.push(`${p.sku} ${p.name}`); continue; }
        report.products++;
        if (dryRun) continue;
        row = (await c.query(`INSERT INTO products(name, slug, description, category_id, ages, price, compare_at, stock, sku, badge, featured, active, art, color,
            subcategory, features, specs, tags, seo_title, seo_description)
          VALUES ($1,$2,$3,$4,$5,$6,NULL,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING id`,
        [p.name, p.slug, p.description, catIds.get(p.category) || null, JSON.stringify(p.ages), p.price, p.stock, p.sku, p.badge, p.featured, !hidden, p.art, p.color,
          p.subcategory, JSON.stringify(p.features), JSON.stringify(p.specs), p.tags, p.seo_title, p.seo_description])).rows[0];
        await c.query("INSERT INTO inventory_movements(product_id, change_qty, stock_after, reason, note) VALUES ($1,$2,$2,'initial','Opening stock (starter catalogue)')", [row.id, p.stock]);
      }
      if (!p.images.length || dryRun) continue;
      if ((await c.query('SELECT 1 FROM product_images WHERE product_id=$1 LIMIT 1', [row.id])).rows.length) continue;
      for (const [i, img] of p.images.entries()) {
        await c.query('INSERT INTO product_images(product_id, small, large, storage_key, position, alt, credit) VALUES ($1,$2,$3,\'\',$4,$5,$6)', [row.id, img.small, img.large, i, img.alt, img.credit || '']);
        report.images++;
      }
    }
  });

  console.log(`${dryRun ? 'Would add' : 'Added'}: ${report.categories} categories, ${report.products} toys${hidden ? ' (hidden)' : ''}, ${report.images} photos.`);
  if (report.skippedSlug.length) console.log(`Skipped (a product with the same web name already exists):\n  ${report.skippedSlug.join('\n  ')}`);
}

main().then(() => pool.end()).catch((e) => { console.error(e.message); pool.end().finally(() => process.exit(1)); });
