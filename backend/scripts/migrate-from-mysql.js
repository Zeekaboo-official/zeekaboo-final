// Copies ALL data from the old MySQL database into the new PostgreSQL database (one-time move).
//
//   1. npm install --no-save mysql2          (the MySQL driver is only needed for this one-time copy)
//   2. Set the PostgreSQL connection as usual (DATABASE_URL or DB_*), and the OLD MySQL database as:
//        MYSQL_URL=mysql://user:password@host:3306/database
//   3. npm run migrate-from-mysql            (add  -- --force  to empty a PostgreSQL database that already has data)
//
// What it does: creates the PostgreSQL tables (migrations), copies every table in foreign-key order keeping the same
// ids, converts MySQL TINYINT(1) → BOOLEAN and DATETIME (UTC) → TIMESTAMPTZ, then moves the id counters past the
// highest id and checks that every table has the same number of rows in both databases.
// Login sessions are not copied (everyone simply logs in again). The MySQL database is only read, never changed.
const migrate = require('../db/migrate');
const { pool } = require('../db');

const TABLES = [
  'admins', 'customers', 'customer_addresses', 'password_resets', 'categories', 'products', 'product_images', 'media',
  'coupons', 'orders', 'inventory_movements', 'order_items', 'order_events', 'order_status_history', 'payments',
  'payment_logs', 'payment_proofs', 'banners', 'pages', 'settings',
];
const BATCH = 200;

async function main() {
  const force = process.argv.includes('--force');
  if (!process.env.MYSQL_URL) throw new Error('Set MYSQL_URL=mysql://user:password@host:3306/database (the old MySQL database).');
  let mysql;
  try { mysql = require('mysql2/promise'); } catch (e) { throw new Error('Run "npm install --no-save mysql2" first (only needed for this one-time copy).'); }

  // Read DATETIME values as UTC (the old app stored UTC), TINYINT(1) as 0/1 (converted below)
  const my = await mysql.createConnection({ uri: process.env.MYSQL_URL, timezone: 'Z', dateStrings: false, supportBigNumbers: true, bigNumberStrings: false });
  await my.query("SET time_zone = '+00:00'");

  console.log('Creating PostgreSQL tables…');
  await migrate();

  const pg = await pool.connect();
  try {
    // Column types in PostgreSQL, to convert booleans
    const { rows: colRows } = await pg.query(`SELECT table_name, column_name, data_type FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = ANY($1)`, [TABLES]);
    const cols = {};
    for (const c of colRows) (cols[c.table_name] = cols[c.table_name] || {})[c.column_name] = c.data_type;

    const existing = [];
    for (const t of TABLES) { const { rows } = await pg.query(`SELECT COUNT(*)::int AS n FROM ${t}`); if (rows[0].n) existing.push(`${t} (${rows[0].n})`); }
    if (existing.length && !force) {
      throw new Error(`The PostgreSQL database already has data in: ${existing.join(', ')}.\n` +
        'Use an empty database (start the app with SEED_SAMPLE_DATA=false or do not start it before copying), or run again with -- --force to empty these tables first.');
    }

    await pg.query('BEGIN');
    if (existing.length) {
      console.log('Emptying existing PostgreSQL tables (--force)…');
      await pg.query(`TRUNCATE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);
    }
    for (const t of TABLES) {
      const [mysqlCols] = await my.query(`SHOW COLUMNS FROM \`${t}\``).catch(() => [[]]);
      if (!mysqlCols.length) { console.log(`  ${t}: not in MySQL – skipped`); continue; }
      const names = mysqlCols.map((c) => c.Field).filter((n) => cols[t] && cols[t][n]);
      const [rows] = await my.query(`SELECT ${names.map((n) => `\`${n}\``).join(', ')} FROM \`${t}\``);
      for (let i = 0; i < rows.length; i += BATCH) {
        const chunk = rows.slice(i, i + BATCH);
        const values = []; const tuples = [];
        for (const r of chunk) {
          tuples.push(`(${names.map((n) => {
            let v = r[n];
            if (cols[t][n] === 'boolean' && v !== null) v = Boolean(Number(v));
            if (v !== null && typeof v === 'object' && !(v instanceof Date) && !Buffer.isBuffer(v)) v = JSON.stringify(v); // MySQL JSON values
            values.push(v);
            return `$${values.length}`;
          }).join(', ')})`);
        }
        await pg.query(`INSERT INTO ${t} (${names.map((n) => `"${n}"`).join(', ')}) VALUES ${tuples.join(', ')}`, values);
      }
      // Move the id counter past the copied ids so new rows get new ids
      if (cols[t].id) await pg.query(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), COALESCE((SELECT MAX(id) FROM ${t}), 0) + 1, false)`);
      console.log(`  ${t}: ${rows.length} rows`);
    }
    await pg.query('COMMIT');

    // Check: same number of rows on both sides
    let ok = true;
    for (const t of TABLES) {
      const [[m]] = await my.query(`SELECT COUNT(*) AS n FROM \`${t}\``).catch(() => [[{ n: 0 }]]);
      const { rows } = await pg.query(`SELECT COUNT(*)::int AS n FROM ${t}`);
      if (Number(m.n) !== rows[0].n) { ok = false; console.error(`  ✗ ${t}: MySQL ${m.n} rows, PostgreSQL ${rows[0].n}`); }
    }
    if (!ok) throw new Error('Row counts do not match – see above.');
    console.log('\nDone: all data copied and row counts match. Uploaded photos stored on disk (STORAGE_DRIVER=local) stay where they are.');
  } catch (e) {
    await pg.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    pg.release();
    await my.end();
    await pool.end();
  }
}

main().catch((e) => { console.error('\nCopy failed:', e.message); process.exit(1); });
