// npm run seed – adds the sample categories, products, pages and slides to an empty database
const migrate = require('../db/migrate');
const { seed } = require('../db/seed');
const { pool } = require('../db');
migrate().then(seed).then(() => pool.end()).catch((e) => { console.error(e.message); process.exit(1); });
