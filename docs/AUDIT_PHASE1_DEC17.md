# Zeekaboo – Phase 1 audit (17 Dec 2026)

This audit reads the delivered project (`Zeekaboo-Update-Dec17-Part8.zip`) and checks it by running it. It changes **no** application code, database, secrets or Cloudflare settings.

**What was run, and where**

| Check | Result |
|---|---|
| `npm ci` (Node 22.23.5, npm 10.9.9) | 178 packages installed |
| `npm run check` | Passed: 119 JS files valid, all required files present, all page links resolve, all packages installed |
| `wrangler deploy --dry-run` (build step included) | Passed: `Wrote 35 pages`, 158 asset files, 2818 KiB upload (622 KiB gzip), all bindings resolved (HYPERDRIVE, UPLOADS, IMAGES, ASSETS). The only error was Cloudflare telemetry being blocked from the test machine |
| Fresh PostgreSQL 16 database, `node server.js` | Migrations 001–008 applied in order; sample data seeded (8 categories, 16 products, 6 pages, 4 slides); server started |
| `GET /healthz`, `/api/boot.js`, `/api/products`, `/api/home`, `/api/pages/contact`, `/shop` | All 200 |
| Admin API smoke test (login, dashboard, categories, products, inventory, coupons, pages, orders, orders CSV, customers, reviews, messages, subscribers, settings, users, unauthenticated access) | 27 / 27 passed (test script kept outside the project; not shipped) |

Not run in this phase: real PayFast, SMTP, R2, Cloudflare Images and Hyperdrive (they need live credentials), browsers across devices, and the live site.

---

## 1. Existing architecture

- **One Express 4 app** (`backend/app.js`) runs in two places through the same code:
  - **Cloudflare Workers** – `worker/index.js` hands requests to Express using `cloudflare:node` `httpServerHandler` (`nodejs_compat`).
  - **Node.js server** – `server.js` (`npm start`).
  - `backend/platform.js` chooses between them. It also carries per-request state and `background()` tasks that Workers waits for.
- **Static website** – `public/` is served by Workers Static Assets. `wrangler.jsonc` sends only dynamic and SEO paths to the Worker.
- **HTML** – 35 pages, written by `tools/pages.js` (version tags on every CSS/JS link). No bundler, no framework, no TypeScript.
- **Storefront JS** – vanilla ES modules in `public/assets/js/store/` (components, sections, page controllers). Header, footer and category menu are built in JavaScript on each page.
- **Admin** – a vanilla JS single-page app: `public/admin/*.html` (15 pages) with `public/assets/js/admin/core.js`, `layout.js` and 11 view modules.
- **Database** – Neon PostgreSQL. On Workers it is reached through **Hyperdrive** (a per-request pool). On Node it is a shared `pg` pool. Migrations run at Node start-up (`backend/db/migrate.js`) or with `npm run migrate`.
- **Storage** – R2 bucket `UPLOADS` (`STORAGE_DRIVER=r2`). Images are checked and re-encoded. Cloudflare Images (`IMAGES` binding) does the WebP conversion on Workers. `sharp` is aliased to a stub on Workers.
- **Scheduled work** – Cron `17 * * * *` cancels unpaid online orders after 24 h and removes expired sessions.
- **Sessions** – `express-session` with a PostgreSQL store (`backend/db/session-store.js`). Cookie `zk_sid`, httpOnly, SameSite=lax, secure in production.

## 2. Existing technologies

Node ≥ 20 · Express 4.22 · express-session · helmet 9 · express-rate-limit 8 · multer 2 · bcryptjs · nodemailer 10 · pg 8 · compression · dotenv · wrangler 4 (dev) · iconv-lite-workers (alias for Workers). Front end: HTML5, CSS (`public/assets/css/store/*`, `admin/*`), vanilla JS, self-hosted Nunito and Quicksand fonts.

## 3. Existing functionality (from routes and controllers)

- **Storefront API** – products and categories, home page (`/api/home`), search, cart quote, checkout, order tracking, customer accounts (login by email code, registration with OTP verification, password reset), reviews, contact form, newsletter, saved addresses, order history.
- **Payments** – PayFast (`/pay/…`), with the access-token request and the payment notification checked by signature (`timingSafeEqual`). Cash on delivery and bank transfer are order types. Payment screenshots (proofs) can be uploaded and are stored in the database.
- **Admin API (`/api/admin`)** – login/logout/password/profile, dashboard, products (CRUD, images, reordering, CSV import, bulk images by SKU), categories (CRUD, image), inventory (list, movements, adjust), orders (list, CSV, detail, proof, status update), customers (list, detail, status), newsletter subscribers (list, CSV, delete), contact messages, reviews (CRUD), coupons (CRUD), pages (CRUD), settings and banner upload (owner only), admin users (owner only).
- **Notifications** – email (`services/mailer.js`, SMTP) and optional WhatsApp Business API (`services/whatsapp.js`, off unless keys are set).
- **SEO** – `services/seo.js` injects meta tags for store pages; `/sitemap.xml` and `/robots.txt` are generated.

## 4. Problems found

**Verified problems**

1. **No automated tests in the project.** `package.json` has no test script, and there is no `tests/` folder. The update reports (Parts 4, 7 and 8) cite test files (`new13.py` … `new18.py`, `flows13.py`, `nokeys13.py`) that are **not in the ZIP**. Those results cannot be reproduced from what was delivered.
2. **Dead CSS on every page.** `public/assets/css/store/unused-quick-view.css` is linked from 20 of the 35 HTML pages. Its file name says it is unused. It should be checked and removed (see §10).
3. **Schema defined in several places.** `database/migrations/001–008` (the runner's source), `database/schema.sql`, `database/setup.sql` (Neon SQL Editor), `database/seed.sql` and `database/seed/*.json`, and `backend/db/seed.js`. The docs ask that `setup.sql` and `schema.sql` be kept in step by hand. Drift between them is likely.
4. **Legacy MySQL code.** `database/mysql/001_schema.mysql.sql` and `backend/scripts/migrate-from-mysql.js` are old. The database wrapper keeps MySQL names (`insertId`, `ER_DUP_ENTRY`) alive by mapping them from PostgreSQL results (`backend/db/index.js`). That mapping works (checked by the admin smoke test), but it is a maintenance trap.
5. **Documentation sprawl.** 19 Markdown files in `docs/` (before this audit). Eight are per-update change logs that overlap. `HOSTINGER_DEPLOYMENT.md` describes a third hosting target, not the Cloudflare one in use. `LIVE_DEPLOYMENT.md` and `CLOUDFLARE_DEPLOYMENT.md` overlap.
6. **Local-development credentials in a committed file.** `wrangler.jsonc` contains `localConnectionString: postgresql://zeekaboo:zeekaboo@…` (only used by `npm run dev`). It is a local default and not the live database, but it should be moved to an environment variable or a `.dev.vars` file.

**Not yet verified (needs live credentials or a browser)**

7. The storefront has not been tested in a browser in this phase. The Dec 17 report says that testing was done with Chromium, but those test scripts are not shipped (see item 1).
8. The Dec 16 "Something went wrong" incident (a shared, broken promise in the home-page cache) was fixed. The fix is documented in `backend/utils/memory-cache.js`. No regression test is delivered.

## 5. UI/UX limitations

- The storefront is hand-built HTML/CSS with several layered CSS files for one design (`base`, `theme`, `premium`, `responsive`, plus page files). Overrides are added at the end of files ("17 Dec (part 8)" block), which makes the cascade hard to reason about.
- Header, footer and the category menu are built client-side on every page, so the first paint and the SEO content depend on JavaScript and on the server's injection in `seo.js`.
- Some sections (shop by age, reviews, videos) were rebuilt in Part 8 with sample content. Sample reviews are labelled, and they are replaced when real reviews exist (`site-config.js`).
- The category menu and the video row use automatic scrolling. Both respect reduced-motion settings (per the Part 8 report).

## 6. Backend limitations

- Good controls: helmet headers, CSRF guard that needs a custom header plus an Origin check (`middleware/security.js`), rate limits on login, uploads and the API, bcrypt (12 rounds) for admins, parameterised SQL (`$1` placeholders everywhere checked), query timeout 20 s, upload validation by MIME type, sniffing and re-encoding (`utils/image-sniff.js`), PayFast signature check with a constant-time compare.
- Workers-specific: one connection pool per request (through Hyperdrive). Background work goes through `platform.background()` and is waited for with `ctx.waitUntil`. The cache (`memory-cache.js`) stores only finished data, never a promise.
- Two runtimes (Node and Workers) share the code. Every new feature has to be checked in both, and that check is manual.
- The `ADMIN_PASSWORD` / `ADMIN_RESET` secrets pattern for first-owner creation works but is easy to leave set.

## 7. Admin portal issues

- The admin API paths used by the admin pages match the Express routes. This was spot-checked by hand across about 60 endpoints, not exhaustively.
- The 27-check API smoke test passes (CRUD on products, categories, coupons, inventory, pages, plus list views and owner-only routes, and rejects requests without a session with 401).
- Not yet verified: each admin screen in a browser, the image upload UI, the CSV import UI, the owner-only user management UI, and the responsive admin layout.
- Admin styles are split across eight CSS files (`admin-base`, `-components`, `-layout`, `-theme`, `-responsive`, `-dialogs`, `-extra`, `-login-toast`). `admin-extra.css` is an overflow file.

## 8. Database-related issues

- Migrations 001–008 apply cleanly on a fresh PostgreSQL 16 database (checked). They run in one transaction each and are recorded in `schema_migrations`.
- Duplicate-key handling uses the MySQL code `ER_DUP_ENTRY`, mapped from SQLSTATE `23505` (see §4.4).
- The sessions table is cleaned hourly by the cron job. The unpaid-order cancellation runs in the same job.
- **Not verified:** Neon's real data, the live `setup.sql`/`seed.sql` state, and any production migration. No migration is proposed in this phase.

## 9. Deployment-related risks

- The `wrangler.jsonc` Hyperdrive id and the R2 bucket name are committed. They are identifiers, not secrets, and that is fine. Secrets (`SESSION_SECRET`, `ADMIN_PASSWORD`, `SMTP_PASS`, PayFast keys) are kept out of Git. Keep it that way.
- `PAYFAST_MODE` is `sandbox` in `wrangler.jsonc`. Switching it to live is a manual production step.
- `BASE_URL` is `https://zeekaboo.com`. Preview deployments will generate links to the live domain unless it is changed.
- Cloudflare Workers Builds deploys on every push to the branch, with no test gate. A failing test would not stop a deploy (because none exist yet).
- Cron and the first-admin bootstrap run on every Worker instance start. They are idempotent, so this is safe.

## 10. Recommended improvements (ordered, low risk first)

1. **Add a real test suite** into the repo: `node:test` for backend units, a smoke test of the admin API (the 27 checks above), and a Playwright run of the main shopping path. Run it in the build step. *(Phase 6)*
2. **Remove `unused-quick-view.css`** after confirming no page or script depends on it. *(Phase 3)*
3. **Make the migrations the single source of truth.** Generate `setup.sql` and `schema.sql` from `database/migrations/` in `tools/`, and delete `database/mysql/` and `migrate-from-mysql.js` after confirming nobody uses them. *(Phase 4, with a backup first)*
4. **Consolidate docs**: one README, one deployment guide per target actually used (Cloudflare), one operations guide, and an archive of the update logs. *(Phase 7)*
5. **Move the local DB default** out of `wrangler.jsonc` into `.dev.vars` (with an example file). *(Phase 5)*
6. **Front end**: replace the scattered CSS with one token-based design system and a set of reusable components. See the architecture decision in Phase 2.

## 11. Proposed final architecture

See `docs/ARCHITECTURE_DECISION_DEC17.md` (Phase 2). In short:

- Keep the Express backend, the database layer, Hyperdrive, R2, the cron job, PayFast and the admin API. Preserve them.
- Keep the admin SPA as it is, and fix it in place.
- Choose the storefront framework (open decision, see Phase 2).

## 12. Migration risks

- Changing the storefront framework touches 35 HTML pages and 37 storefront JS modules. Every SEO tag, redirect (`/c/`, `/p/`, `/product/`) and old address must keep working.
- A second build (Next.js or Vite) changes the Cloudflare build command, the output directory and the Workers configuration. That is a deployment change, so it needs a staging deployment first.
- Two pages that take payments (checkout, PayFast return) must keep their exact behaviour. Their tests must exist before they are touched.
- Hyperdrive and per-request pools must work with the new framework's server runtime. That is not verified for any framework yet.

## 13. Testing requirements

| Area | Test | Current status |
|---|---|---|
| Build and config | `npm run check`, `wrangler deploy --dry-run` | Passed |
| Database | Fresh migrations on PostgreSQL 16 | Passed |
| Backend start | `node server.js` against PostgreSQL | Passed |
| Public API | Health, boot, products, home, pages | Passed (smoke) |
| Admin API | CRUD and auth (27 checks) | Passed (smoke, not shipped as a test file) |
| Customer auth (OTP, reset) | Needs SMTP | Not run |
| Checkout, PayFast, COD, bank transfer | Needs PayFast sandbox keys | Not run |
| R2 uploads, Cloudflare Images | Needs R2 and Images bindings | Not run |
| Hyperdrive | Needs a Hyperdrive config | Not run |
| Responsive layouts and browser behaviour | Browser tests at phone, tablet, laptop and desktop widths | Not run in this phase |
| Live site | Production checks after deployment | Not run (out of scope) |

Each row must be reported as one of: tested successfully, implemented but not tested, requires external credentials, requires manual Cloudflare configuration, or requires production verification.
