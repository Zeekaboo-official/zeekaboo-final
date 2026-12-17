// Builds the admin panel's HTML page files in public/admin/ from tools/pages.config.json.
//
//   npm run pages        rewrite every admin page (after changing the admin CSS/JS lists or a page entry)
//
// The customer storefront is a Next.js app in src/app (see README). It no longer uses HTML shells from this tool:
// a new information page is added in Admin panel → Pages and is served at /page/<link-name> automatically.
// Every admin page is a small HTML "shell": the panel is drawn by the JavaScript files it loads.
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
  for (const p of cfg.adminPages) { fs.writeFileSync(path.join(root, 'public', p.file), adminPage(p)); n++; }
  // check every referenced file exists
  const missing = [];
  const all = [...cfg.adminCss.map((c) => `css/admin/${c}.css`),
    ...[...cfg.adminScriptsBefore, ...cfg.adminScriptsAfter, ...cfg.adminPages.flatMap((p) => p.scripts)]
      .filter((f) => !f.startsWith('/')).map((f) => `js/${f}.js`)];
  for (const f of new Set(all)) if (!fs.existsSync(path.join(root, 'public', 'assets', f))) missing.push(f);
  console.log(`Wrote ${n} admin pages.`);
  if (missing.length) { console.error('Missing files: ' + missing.join(', ')); process.exitCode = 1; }
}

build();
