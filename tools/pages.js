// Builds the HTML page files in public/ from tools/pages.config.json.
//
//   npm run pages                                   rewrite every page (after changing the CSS/JS lists or a page entry)
//   npm run new-page -- gift-guide "Gift guide"     add a new information page: public/pages/gift-guide.html
//                                                   (also adds it to assets/js/addresses.js so /page/gift-guide opens it)
//
// Every store page is a small HTML "shell": the header, footer and page content are drawn by the JavaScript files
// it loads. So a page file only lists its stylesheets and scripts – which is what this tool writes.
const fs = require('fs');
const crypto = require('crypto');
// Version tag for CSS / JS files: "?v=" + the first 10 characters of the file's fingerprint. When a file changes, its
// address changes, so browsers can keep CSS and JS for a long time (public/_headers) and still get every update at once.
const ver = (rel) => {
  try { return '?v=' + crypto.createHash('sha1').update(fs.readFileSync(path.join(__dirname, '..', 'public', 'assets', rel))).digest('hex').slice(0, 10); } catch (e) { return ''; }
};
const path = require('path');

const root = path.join(__dirname, '..');
const cfgFile = path.join(__dirname, 'pages.config.json');
const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function head(r, title, css, desc, noindex) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${noindex ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="icon" type="image/svg+xml" href="${r}assets/icons/favicon.svg">
<link rel="preload" href="${r}assets/fonts/nunito.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${r}assets/fonts/quicksand.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}assets/fonts/fonts.css${ver('fonts/fonts.css')}">
${css.map((c) => `<link rel="stylesheet" href="${r}assets/css/${c}.css${ver(`css/${c}.css`)}">`).join('\n')}
</head>`;
}
const scripts = (r, list) => list.map((f) => `<script src="${f.startsWith('/') ? f : `${r}assets/js/${f}.js${ver(`js/${f}.js`)}`}"></script>`).join('\n');

function storePage(p) {
  const r = p.root !== undefined ? p.root : (p.file.startsWith('pages/') ? '../' : '');
  const attrs = ` data-root="${r}" data-page="${p.page}"${p.slug ? ` data-slug="${p.slug}"` : ''}`;
  const js = [...cfg.storeScriptsBefore, ...p.scripts, ...cfg.storeScriptsAfter];
  return `${head(r, cfg.storeTitle, cfg.storeCss.map((c) => 'store/' + c), cfg.storeDescription, p.private)}
<body${attrs}>
<!-- ${p.comment} -->
<!-- The header, page content and footer are drawn here by the scripts below. Shop data comes from the server (/api/boot.js). -->
${scripts(r, js)}
</body>
</html>
`;
}

function adminPage(p) {
  const r = '../';
  const js = [...cfg.adminScriptsBefore, ...p.scripts, ...cfg.adminScriptsAfter];
  return `${head(r, cfg.adminTitle, cfg.adminCss.map((c) => 'admin/' + c), cfg.adminDescription, true)}
<body data-root="../" data-page="${p.page}">
<!-- ${p.comment} -->
<!-- The admin panel is drawn here by the scripts below -->
${scripts(r, js)}
</body>
</html>
`;
}

function build() {
  let n = 0;
  for (const p of cfg.storePages) { fs.writeFileSync(path.join(root, 'public', p.file), storePage(p)); n++; }
  for (const p of cfg.adminPages) { fs.writeFileSync(path.join(root, 'public', p.file), adminPage(p)); n++; }
  // check every referenced file exists
  const missing = [];
  const all = [...cfg.storeCss.map((c) => `css/store/${c}.css`), ...cfg.adminCss.map((c) => `css/admin/${c}.css`),
    ...[...cfg.storeScriptsBefore, ...cfg.storeScriptsAfter, ...cfg.adminScriptsBefore, ...cfg.adminScriptsAfter,
      ...cfg.storePages.flatMap((p) => p.scripts), ...cfg.adminPages.flatMap((p) => p.scripts)].filter((f) => !f.startsWith('/')).map((f) => `js/${f}.js`)];
  for (const f of new Set(all)) if (!fs.existsSync(path.join(root, 'public', 'assets', f))) missing.push(f);
  console.log(`Wrote ${n} pages.`);
  if (missing.length) { console.error('Missing files: ' + missing.join(', ')); process.exitCode = 1; }
}

function newPage(slug, title) {
  if (!/^[a-z0-9-]{2,60}$/.test(slug || '')) throw new Error('Usage: npm run new-page -- my-page "My page title"   (link name: lowercase letters, numbers and -)');
  const file = `pages/${slug}.html`;
  if (cfg.storePages.some((p) => p.file === file)) throw new Error(`${file} already exists in tools/pages.config.json`);
  cfg.storePages.push({ file, page: 'text', slug, scripts: ['store/pages/content-page'], comment: `${title || slug} – text is edited in Admin panel → Pages (link name: ${slug})` });
  fs.writeFileSync(cfgFile, JSON.stringify(cfg, null, 2) + '\n');
  // Make "/page/<slug>" open the new file (addresses.js is used by the browser and the server)
  addToMap('public/assets/js/addresses.js', /const INFO = \{([^}]*)\};/, `'${slug}': ['${slug}.html', '/page/${slug}'],`);
  build();
  console.log(`\nCreated public/${file}.
Next: in the admin panel → Pages → "+ Add page", use the link name "${slug}" and write the text.
Link to it as /page/${slug} (for example in assets/js/site-config.js → footerHelpLinks).`);
}

function addToMap(file, re, entry) {
  const f = path.join(root, file); const src = fs.readFileSync(f, 'utf8'); const m = src.match(re);
  if (!m) { console.warn(`Could not update ${file} – add ${entry} to it by hand.`); return; }
  fs.writeFileSync(f, src.replace(m[0], m[0].replace(/,?\s*\};$/, `,\n    ${entry}\n  };`)));
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'new') newPage(args[0], args.slice(1).join(' '));
else build();
