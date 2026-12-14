// Fills an EMPTY database with the Zeekaboo categories, sample products, information pages, home page slides and settings
// (taken from database/seed/*.json – the same content as the original website).
// Runs automatically on the first start (set SEED_SAMPLE_DATA=false to skip), or: npm run seed
const fs = require('fs');
const path = require('path');
const { query, tx } = require('./index');
const { saveSettings, getSettings } = require('../services/settings');
const inventory = require('../services/inventory');

const dir = path.join(__dirname, '..', '..', 'database', 'seed');
const load = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

async function seed() {
  if ((await query('SELECT COUNT(*) AS n FROM categories')).rows[0].n > 0) { console.log('Database already has data – seed skipped.'); return; }
  const cats = load('categories.json'); const prods = load('products.json'); const pages = load('pages.json'); const banners = load('banners.json'); const settings = load('settings.json');
  await tx(async (c) => {
    const catId = new Map();
    for (const k of cats) {
      const r = await c.query('INSERT INTO categories(slug, name, description, art, color, extra_art, position, active) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',
        [k.slug, k.name, k.description, k.art, k.color, JSON.stringify(k.extra_art || []), k.position, k.active]);
      catId.set(k.id, r.insertId);
    }
    for (const p of prods) {
      const r = await c.query(`INSERT INTO products(slug, name, description, category_id, ages, price, compare_at, stock, sku, badge, featured, active, art, color, created_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,0,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
      [p.slug, p.name, p.description, catId.get(p.category_id) || null, JSON.stringify(p.ages || []), p.price, p.compare_at, p.sku, p.badge, p.featured, p.active, p.art, p.color, p.created_at ? new Date(p.created_at) : new Date()]);
      if (p.stock) await inventory.adjust(c, r.insertId, p.stock, 'initial', { note: 'Sample opening stock' });
    }
    for (const g of pages) await c.query('INSERT INTO pages(slug, title, body) VALUES ($1,$2,$3) ON CONFLICT (slug) DO NOTHING', [g.slug, g.title, g.body]);
    for (const [i, b] of banners.entries()) {
      await c.query('INSERT INTO banners(position, theme, tag, title, highlight, text, button, link, sticker, art, image) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
        [i, b.theme, b.tag || '', b.title, b.highlight, b.text, b.button, b.link, b.sticker || '', b.art, b.image || '']);
    }
  });
  await saveSettings({ ...(await getSettings()), ...settings });
  console.log(`Sample data added: ${cats.length} categories, ${prods.length} products, ${pages.length} pages, ${banners.length} slides.`);
}

module.exports = { seed };
