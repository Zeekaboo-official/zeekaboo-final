// Pre-deploy check (part of npm run build / npm run deploy; on its own: npm run check)
// Nothing needs compiling. This checks every JavaScript file for syntax errors, that required files exist,
// that packages are installed, and warns about missing environment settings.
require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env'), quiet: true });
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..', '..');
let failed = 0;
const fail = (m) => { console.error('  ✗ ' + m); failed++; };
const ok = (m) => console.log('  ✓ ' + m);
const warn = (m) => console.log('  ! ' + m);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

console.log('Checking JavaScript files…');
const js = [path.join(root, 'server.js'), ...['backend', 'public', 'worker', 'tools'].flatMap((d) => walk(path.join(root, d)))].filter((f) => f.endsWith('.js'));
const before = failed;
for (const f of js) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { fail(`${path.relative(root, f)}: ${String(e.stderr).split('\n').slice(0, 4).join(' ')}`); }
}
if (failed === before) ok(`${js.length} files are valid`);

console.log('Checking required files…');
const need = ['server.js', 'package.json', 'wrangler.jsonc', 'worker/index.js', 'public/_headers', 'database/migrations/001_schema.sql', 'public/pages/404.html', 'next.config.ts', 'src/app/layout.tsx',
  'public/admin/index.html', 'public/assets/js/admin-site.js', 'public/assets/fonts/fonts.css'];
const missing = need.filter((f) => !fs.existsSync(path.join(root, f)));
missing.forEach((f) => fail(`missing ${f}`));
if (!missing.length) ok('all required files present');

const STORE = require(path.join(root, 'public/assets/js/addresses.js'));
console.log('Checking that every page links to files that exist…');
let broken = 0;
for (const f of walk(path.join(root, 'public')).filter((x) => x.endsWith('.html'))) {
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)) {
    const ref = m[1];
    if (/^(https?:|mailto:|tel:|data:)/.test(ref) || ref.startsWith('/api/')) continue;
    if (ref.startsWith('/') && STORE.parse(ref)) continue; // a store page: drawn by the Next.js storefront (src/app)
    const target = ref.startsWith('/') ? path.join(root, 'public', ref) : path.join(path.dirname(f), ref);
    if (!fs.existsSync(target)) { fail(`${path.relative(root, f)} → ${ref} not found`); broken++; }
  }
}
if (!broken) ok('all page links found');

console.log('Checking packages…');
const pkg = require(path.join(root, 'package.json'));
const notInstalled = Object.keys(pkg.dependencies).filter((dep) => { try { require.resolve(dep, { paths: [root] }); return false; } catch (e) { return true; } });
notInstalled.forEach((dep) => fail(`package "${dep}" is not installed – run npm install`));
if (!notInstalled.length) ok('all packages installed');

console.log('Checking Cloudflare settings (wrangler.jsonc)…');
const wr = fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8');
if (wr.includes('PASTE-YOUR-HYPERDRIVE-ID-HERE')) warn('wrangler.jsonc: paste your Hyperdrive id (needed for npm run deploy – docs/CLOUDFLARE_DEPLOYMENT.md step 2)'); else ok('Hyperdrive id set');
const wBase = (wr.match(/"BASE_URL"\s*:\s*"([^"]*)"/) || [])[1] || '';
if (wBase.startsWith('https://')) ok(`BASE_URL on Cloudflare: ${wBase}`); else warn('wrangler.jsonc: vars.BASE_URL should be your https:// address');

console.log('Checking .env settings (Node.js server and the database scripts)…');
const env = process.env;
if (env.DATABASE_URL || (env.DB_USER && env.DB_NAME)) ok('database settings found'); else warn('database not set: add DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME');
if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 32) ok('SESSION_SECRET'); else warn('SESSION_SECRET missing or shorter than 32 characters (required on the live site)');
if (env.BASE_URL && env.BASE_URL.startsWith('https://')) ok('BASE_URL'); else warn('BASE_URL should be your https:// address on the live site');
if (!env.SMTP_HOST) warn('SMTP not set: order emails and password-reset emails will not be sent');
if (!env.PAYFAST_MERCHANT_ID) warn('PayFast not set: online payment stays hidden until you add the keys');

if (failed) { console.error(`\n${failed} problem(s) found.`); process.exit(1); }
console.log('\nBuild check passed.');
