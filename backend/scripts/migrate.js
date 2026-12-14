// npm run migrate – creates/updates the database tables
const migrate = require('../db/migrate');
const { pool } = require('../db');
migrate().then(() => { console.log('Database is up to date.'); return pool.end(); }).catch((e) => { console.error(e.message); process.exit(1); });
