// Applies every .sql file in database/migrations once, in name order. Run by the app on start, or: npm run migrate
const fs = require('fs');
const path = require('path');
const { pool } = require('./index');

const LOCK_ID = 7426001; // any fixed number: only one copy of the app migrates at a time

async function migrate() {
  const conn = await pool.connect();
  try {
    await conn.query('SELECT pg_advisory_lock($1)', [LOCK_ID]);
    await conn.query('CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(190) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)');
    const dir = path.join(__dirname, '..', '..', 'database', 'migrations');
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
    const { rows } = await conn.query('SELECT name FROM schema_migrations');
    const done = new Set(rows.map((r) => r.name));
    for (const f of files) {
      if (done.has(f)) continue;
      const sql = fs.readFileSync(path.join(dir, f), 'utf8');
      // Each migration file runs in one transaction: it is applied completely or not at all
      await conn.query('BEGIN');
      try {
        await conn.query(sql);
        await conn.query('INSERT INTO schema_migrations(name) VALUES ($1)', [f]);
        await conn.query('COMMIT');
      } catch (e) {
        await conn.query('ROLLBACK').catch(() => {});
        throw new Error(`Migration ${f} failed: ${e.message}`);
      }
      console.log('Applied migration', f);
    }
  } finally {
    await conn.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]).catch(() => {});
    conn.release();
  }
}

module.exports = migrate;
