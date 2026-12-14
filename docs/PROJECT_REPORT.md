# Zeekaboo – Project Report (analysis, file changes, test results)

Date: 14 December 2026. Covers the project in this ZIP and how it differs from the site currently live on zeekaboo.com.

## 1. What the project is (from the files)

| Part | Technology | Where |
|---|---|---|
| Frontend | Plain **HTML + CSS + JavaScript** (no framework, **no build step**). Pages are small HTML shells; the header, footer and page content are drawn by scripts | `public/` |
| Frontend routing | Short addresses (`/shop`, `/c/<category>`, `/p/<product>`, `/page/<slug>`, `/track`, `/account`) translated in the browser (`assets/js/links.js`, `store/navigation.js`) and on the server (`backend/routes/site.routes.js`) | |
| Backend | **Node.js + Express 4** | `backend/` (app: `backend/app.js`) |
| Entry points | **Cloudflare Worker:** `worker/index.js` · **Node.js server:** `server.js` | |
| Database | **PostgreSQL** via `pg`; on Cloudflare through **Hyperdrive** | `backend/db/`, `database/` |
| Schema / migrations | `database/migrations/001_schema.sql` (21 tables), `002_checkout_address.sql`; runner `backend/db/migrate.js`; browser-only setup `database/setup.sql` + `database/seed.sql` | |
| Authentication | Admins and customers: **bcrypt** password hashes, **sessions stored in PostgreSQL** (`express-session`), HttpOnly + SameSite=Lax + Secure cookies; owner/staff roles (`backend/middleware/auth.js`) | |
| Security | helmet headers + `public/_headers`, CSRF check (custom header + Origin), rate limits, parameterised SQL, server-side validation, upload checks | `backend/middleware/` |
| Cart | In the browser (`store/cart.js`), **prices and stock re-checked by the server** (`/api/cart/quote`, and again when ordering) | |
| Checkout & orders | `store/pages/checkout.js` → `POST /api/orders` → `backend/services/orders.js` (transaction, row locks, stock, coupon, duplicate-submit key) | |
| Payments | COD, bank transfer (+ proof upload), **PayFast Pakistan** hosted checkout with server-side signature check | `backend/services/payments/`, `backend/controllers/payments.controller.js` |
| File storage | Cloudflare **R2** (`STORAGE_DRIVER=r2`), or database / local folder on Node.js hosting | `backend/services/storage.js` |
| Scheduled jobs | Hourly: cancel online orders unpaid for 24 h, delete expired sessions (Cron Trigger) | `wrangler.jsonc`, `backend/app.js` |
| Configuration | `wrangler.jsonc` (Cloudflare), `.env.example` (all settings explained), `.dev.vars.example` (local preview) | |
| Packages | `package.json` / `package-lock.json`: express, pg, bcryptjs, express-session, helmet, multer, nodemailer, express-rate-limit, compression, dotenv, sharp (Node only); dev: wrangler | |

Frontend and backend are **one deployment** on one domain: the website calls `/api/…` on its own address, so no API
URL setting or CORS configuration is needed.

## 2. Issues found and fixed in this round

| # | Issue | Fix | Affects |
|---|---|---|---|
| 1 | `BASE_URL` pointed at the temporary `zeekaboo.zeekaboo-official.workers.dev` address, but the shop goes live on **zeekaboo.com**. Order-email links, password-reset links, the sitemap and PayFast's return/notification addresses would have pointed at the temporary address | `wrangler.jsonc` → `BASE_URL = https://zeekaboo.com`. Testing on the workers.dev address still works (same-site requests are accepted) | Deployment config |
| 2 | **GitHub's website uploads at most 100 files at a time**; the `public` folder alone has 110, so a single drag-and-drop would leave the site incomplete | Deployment guide uploads in 3 batches (83 + 36 + 74 files), with the exact GitHub addresses to use | Deployment process |
| 3 | No guide covered **moving zeekaboo.com from the Pages site to the Worker** safely (backup, order, undo) | `docs/LIVE_DEPLOYMENT.md` | Deployment process |

Checked and found correct (no change needed): Worker entry point, static-asset routing (`run_worker_first`, `_headers`),
Hyperdrive/R2/Images/Cron bindings, database connection per request, migrations (002 only adds columns with defaults:
no data loss), session cookies in production (Secure over https), CSRF/Origin rule, PayFast signature + amount checks +
single processing, no secrets in the code or in `public/`.

## 3. File change report

### A. Important existing files (kept)
| File / folder | Purpose |
|---|---|
| `public/index.html`, `public/pages/*.html`, `public/admin/*.html` | Page shells for the store (home + 19 pages) and admin panel (15 pages) |
| `public/assets/css/store/*.css`, `public/assets/css/admin/*.css` | All styles (`theme.css` = colours, fonts, widths) |
| `public/assets/js/site-config.js` | Easy settings: home section order, header buttons, footer links |
| `public/assets/js/store/…` | Store scripts: `core.js`, `cart.js`, `components/`, `sections/home/`, `pages/` |
| `public/assets/js/admin/…` | Admin panel scripts (one view per section) |
| `public/assets/fonts`, `images`, `icons` | Nunito + Fredoka fonts, logo, favicon |
| `backend/app.js`, `routes/`, `controllers/`, `services/`, `middleware/`, `db/`, `config/` | Server: API, checkout, orders, payments, accounts, admin, security |
| `database/migrations/001_schema.sql`, `database/seed/*.json` | Database tables; starting content |
| `server.js` | Start as a Node.js server (alternative hosting) |
| `tools/pages.js`, `tools/pages.config.json` | Regenerates the HTML page shells (optional developer tool) |

### B. Files added (compared with the earlier server version)
| File | Why | Needed live? |
|---|---|---|
| `worker/index.js` | Runs the Express app on Cloudflare Workers; creates the first admin from secrets; hourly cron | **Yes** |
| `worker/stubs/sharp.js` | Stand-in for the `sharp` image library, which can't run on Workers | **Yes** (build) |
| `wrangler.jsonc` | Cloudflare configuration: Worker, website folder, Hyperdrive, R2, Images, cron, settings | **Yes** |
| `backend/platform.js` | Detects Cloudflare vs Node.js; background tasks | **Yes** |
| `backend/utils/image-sniff.js` | Checks uploaded images without native libraries | **Yes** |
| `database/migrations/002_checkout_address.sql` | New checkout address fields (adds columns only) | **Yes** |
| `database/setup.sql`, `database/seed.sql` | Create tables / starting content from Neon's SQL Editor (no terminal) | Yes, once |
| `public/_headers` | Security headers and cache times for website files | **Yes** |
| `public/assets/js/store/components/*`, `sections/home/*`, `site-config.js`, `css/store/theme.css`, `css/admin/admin-theme.css` | Header, footer, menu and home sections as separate editable files | **Yes** |
| `.dev.vars.example` | Settings for testing on a computer | No |
| `docs/LIVE_DEPLOYMENT.md`, `docs/PROJECT_REPORT.md`, `docs/CLOUDFLARE_DEPLOYMENT.md`, `docs/LOCAL_DEVELOPMENT.md` | Guides | No (reading only) |

### C. Files modified (recent rounds)
| File | Was | Now | Area |
|---|---|---|---|
| `public/assets/css/store/header.css` | Multicolour announcement bar; header not sticking | Solid dark-purple bar; sticky header; category arrow styles | Frontend |
| `public/assets/js/store/components/header.js`, `category-menu.js`, `layout.js` | Category pills only | Left/right arrows + automatic scrolling | Frontend |
| `public/assets/js/store/sections/home/hero.js` | Autoplay off on "reduce motion" devices; stopped after a swipe | Always autoplays, resumes after manual use, pauses on hover | Frontend |
| `public/assets/js/store/pages/home.js`, `sections/home/top-picks.js` | Top picks could leave one card alone | Two full rows (Top-pick products first) | Frontend |
| `public/assets/js/store/pages/checkout.js`, `css/store/checkout.css`, `store/core.js` | One "Full name / Full address" form | Sections: contact · Pakistan address · shipping method · payment cards with instructions · summary that stays in view | Frontend |
| `backend/services/orders.js` | Name + one address line | Validates and saves first/last name, province, area, street, house, postal code (older format still accepted) | Backend + database |
| `backend/controllers/store.controller.js` | – | Sends provinces and bank details (when bank transfer is on) to checkout | Backend |
| `database/seed/settings.json` | Empty contact details | Your WhatsApp/phone/email, and Instagram/Facebook as full links | Database content |
| `worker/index.js` | – | First owner account from `ADMIN_EMAIL`/`ADMIN_PASSWORD` secrets | Deployment |
| `wrangler.jsonc` | `BASE_URL` = workers.dev | `BASE_URL = https://zeekaboo.com` | Deployment |
| `README.md`, `.env.example`, `docs/CLOUDFLARE_DEPLOYMENT.md`, `docs/PAYMENT_GATEWAYS.md` | – | Updated for the above | Docs |

### D. Not in this project (only in the static site currently live) – not needed any more
| File in the live static site | Why it's not here |
|---|---|
| `assets/data/store-data.js` | Products and settings now come from the database (`/api/boot.js`) |
| `assets/js/static/static-api.js`, `admin-static.js` | Browser-only stand-ins for the server; replaced by the real server |
| `_redirects`, root `404.html`, `robots.txt`, `sitemap.xml` | Handled by the server (`backend/routes/site.routes.js`); sitemap built from the database |
| `BACKEND.md` | Described the limits of the static version |

Nothing was deleted from this project in this round.

### E. Missing items
No files are missing. Only **values** must be supplied by you: the Hyperdrive ID, the secrets (`SESSION_SECRET`,
`ADMIN_EMAIL`, `ADMIN_PASSWORD`, optional SMTP and PayFast), your real bank details and WhatsApp number (Admin → Settings).

## 4. Test report

All tests ran on a test computer, in Cloudflare's own Workers runtime (`wrangler dev`) over **https** with the
production settings (`NODE_ENV=production`), against PostgreSQL through Hyperdrive's local mode, local R2 and Images.
PayFast was replaced by a local stand-in that signs replies the way PayFast does.

| Area | Result |
|---|---|
| Orders, payments, accounts, admin, security (98 checks): COD order saved with number + *Unpaid* status and address parts; stock taken and returned; coupon; bank transfer + screenshot; PayFast redirect, paid, cancelled, forged/unsigned notifications ignored, repeated notification processed once; customer register/login/addresses/password reset; admin orders, refunds, CSV, products with photos to R2, inventory, pages, banners, customers, staff role; CSRF, SQL injection, cookie flags, rate limit | **98/98 passed** (production mode, https) · also 98/98 as a plain Node.js server |
| Website (72 checks): banner autoplay (incl. "reduce motion" devices), sticky header, solid announcement bar, category arrows + auto-scroll, 18 store pages at 1366/1024/820/390/320 px with no sideways scrolling, checkout sections, field widths, payment options + instructions, shipping by city, form errors, COD + bank orders from a phone layout, no JavaScript errors, no failed requests | **72/72 passed** |
| Links: every link on store and admin pages | **99/99 open**; all **12 admin pages** load |
| Setup without terminal: tables + content from `setup.sql`/`seed.sql` only, first admin from secrets, COD order visible in admin | **Passed** |
| Fresh install from the ZIP: packages install, Cloudflare build (dry run) lists HYPERDRIVE, UPLOADS, IMAGES | **Passed** |

**Not tested (needs your accounts):** the real deployment on your Cloudflare account; Neon over the internet;
zeekaboo.com DNS/SSL; real PayFast (sandbox and live keys); sending email through your mailbox; Pakistani internet
providers' connection behaviour. Check these with the list in `docs/LIVE_DEPLOYMENT.md`, Step 11.

**Still to configure by you:** Workers Paid plan · Hyperdrive ID in `wrangler.jsonc` · R2 bucket · secrets · bank
details and real WhatsApp number in Admin → Settings · PayFast merchant account (then keys and live mode) · optional
SMTP · domain move (Step 8) and Pakistan settings (Step 9).
