// Create the first owner account, add another owner, or reset an admin's password:
//   npm run create-admin -- you@example.com "a-long-password" "Your Name"
// The account is created as "owner" (full access). Staff accounts are added in Admin → Admin users.
const bcrypt = require('bcryptjs');
const migrate = require('../db/migrate');
const { query, pool } = require('../db');
const { isEmail } = require('../utils/helpers');

(async () => {
  const [email, password, name = 'Owner'] = process.argv.slice(2);
  if (!email || !isEmail(email) || !password || password.length < 10) {
    console.error('Usage: npm run create-admin -- you@example.com "password (at least 10 characters)" "Your Name"');
    process.exit(1);
  }
  await migrate();
  await query(`INSERT INTO admins(email, name, password_hash, role, active) VALUES ($1,$2,$3,'owner',TRUE)
    ON CONFLICT (email) DO UPDATE SET password_hash=EXCLUDED.password_hash, name=EXCLUDED.name, role='owner', active=TRUE`, [email.toLowerCase(), name, await bcrypt.hash(password, 12)]);
  console.log('Owner account saved:', email.toLowerCase());
  await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
