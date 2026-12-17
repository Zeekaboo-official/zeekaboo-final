# Zeekaboo – online toy shop

Zeekaboo's website: the customer storefront, customer accounts, checkout (Cash on Delivery, bank / wallet transfer,
card & wallet via PayFast), order tracking, emails, and the admin panel. It runs as **one Cloudflare Worker** that
deploys from GitHub, with the data in **Neon PostgreSQL** (through Cloudflare Hyperdrive) and uploaded photos in
**Cloudflare R2**.

Version 5 (December 2026) rebuilt every customer page in **Next.js + React + TypeScript** with a new design.
Version 6 adds a **starter catalogue of 216 toys** (232 with the original 16), **brands**, product **types**
(subcategories), **wish lists**, **search suggestions**, a richer **product page** (tabs, specifications, reviews and a
review form, "frequently bought together", recently viewed), a **category menu**, new home page sections and 15 new toy
illustrations. Report: `docs/V6_REPORT_DEC17.md`. The backend, payments, admin panel, Cloudflare resources and GitHub
deployment are the same; the database gets one additive update (`database/migrations/009_catalog_v6.sql`).

Contents: [1 How it works](#1-how-it-works) · [2 Folder structure](#2-folder-structure) ·
[3 Run it on your computer](#3-run-it-on-your-computer) · [4 Settings and secrets](#4-settings-and-secrets) ·
[5 Database (Neon)](#5-database-neon) · [6 Deploy to Cloudflare](#6-deploy-to-cloudflare) ·
[7 Updating through GitHub](#7-updating-through-github) · [8 Tests](#8-tests) ·
[9 Editing the website](#9-editing-the-website) · [10 Maintenance](#10-maintenance) · [11 More guides](#11-more-guides)

---

## 1. How it works

```
Visitor ─→ Cloudflare Worker (worker/index.js)
             ├─ static files ────────────── .open-next/assets  (public/ + the storefront's /_next/static/ files)
             ├─ /api /pay /uploads /media /admin /healthz /sitemap.xml /robots.txt
             │        └─→ Express backend (backend/app.js) ──→ Hyperdrive ──→ Neon PostgreSQL
             │                                              └─→ R2 bucket "zeekaboo-uploads" (photos)
             ├─ old addresses (/p/…, /c/…, /pages/….html, /track, /search…) ─→ 301 redirect to the clean address
             └─ every other page (/, /shop, /product/…, /checkout, /account…)
                      └─→ Next.js storefront (src/app, built by OpenNext into .open-next/worker.js)
                              reads shop data by calling the Express backend inside the same request
PayFast ⇄ /pay/payfast/… (signed notifications; an order is marked paid only after PayFast's signature checks out)
Hourly Cron Trigger → cancel online orders unpaid for 24 h, delete expired sessions
```

- **Storefront** (`src/`): Next.js 16 (App Router), React 19, TypeScript. Pages are drawn on the server for every
  visit (current stock and prices), so search engines get the full page, title, description, canonical address,
  Open Graph tags and structured data. Interactive parts (cart, filters, checkout, account) run in the browser.
- **Backend** (`backend/`): Express 4 on Cloudflare's Node.js compatibility (`nodejs_compat`). All business rules
  live here: products, stock, prices, coupons, delivery fees, orders, payments, customer accounts, email codes,
  emails, reviews, admin API. The storefront never talks to the database directly.
- **Admin panel** (`public/admin/`, `public/assets/js/admin/`): unchanged plain HTML/CSS/JS served as static files;
  it uses `/api/admin/…`.
- **Search-engine tags** come from one place, `backend/services/seo.js`, used through `GET /api/seo`; the rules are
  the same as before version 5 (checked by `npm run test:seo`).
- **Security**: every storefront page gets a fresh Content-Security-Policy *nonce*: only the page's own scripts can
  run. The admin panel and static files keep the strict policy in `public/_headers` (no inline scripts at all).
  Logins use secure cookies; every change request needs the `X-Requested-With` header and a same-site origin
  (CSRF protection); per-visitor rate limits protect logins, codes, orders, contact and review forms.
- **Cart**: kept on the customer's device (`localStorage`, key `zk-cart-v2`, the same key as before, so carts
  survived the redesign). Prices, stock, delivery fee and discount are always recalculated by the server.

## 2. Folder structure

```
├── src/                          Next.js storefront (customer pages)
│   ├── app/                      one folder per address: page.tsx (+ layout.tsx = header/footer frame)
│   │   ├── page.tsx              home page          ├── shop/            All toys + search (/shop?q=…)
│   │   ├── category/[slug]/      /category/<name>   ├── product/[slug]/  /product/<name>
│   │   ├── brand/[slug]/         /brand/<name>      ├── wishlist/        the visitor's wish list
│   │   ├── checkout/  order/[number]/  track-order/
│   │   ├── about/ contact/ shipping-delivery/ returns-refunds/ privacy-policy/ terms-and-conditions/  page/[slug]/
│   │   ├── account/ login/ register/ forgot-password/ reset-password/
│   │   └── not-found.tsx  error.tsx  global-error.tsx
│   ├── components/               reusable parts
│   │   ├── layout/               announcement bar, header, search suggestions, category bar + menu, drawers, footer
│   │   ├── home/                 hero slider, product rows, shop by age, reviews, videos, store visit…
│   │   ├── product/              product card, wish-list heart, gallery + photo viewer, buy box, tabs, review form,
│   │   │                         bought together, recently viewed
│   │   ├── wishlist/             wish list page
│   │   ├── shop/                 filters + results (shop-state.ts = filter rules)
│   │   ├── checkout/  order/  account/  content/   (contact form, information pages)
│   │   └── ui/                   icons, breadcrumbs, section heading, sliders…
│   ├── lib/                      store.tsx (cart & shared state) · lists.tsx (wish list, recently viewed) · api.ts ·
│   │                             server-api.ts (server → backend) · seo.tsx · format.ts · site.ts ★ · types.ts
│   └── styles/                   tokens.css ★ (colours, fonts, spacing) · base · components · layout · home · pages
├── backend/                      Express API (unchanged business logic)
│   ├── app.js  config/  db/  middleware/  routes/  controllers/  services/  utils/
│   └── scripts/                  migrate, seed, create-admin, check, migrate-from-mysql
├── database/                     setup.sql (all tables) · seed.sql (store content) · migrations/
│   └── catalog/                  starter catalogue: products.js (data) → catalog.sql / catalog.csv, photos-needed.csv
├── public/                       static files (copied into .open-next/assets by the build)
│   ├── admin/                    admin panel pages (written by tools/pages.js)
│   ├── assets/                   fonts, images, icons, videos, admin CSS/JS, addresses.js (shared address rules),
│   │                             pay.css (PayFast hand-over page)
│   ├── pages/404.html            "not found" page for backend addresses
│   └── _headers                  security headers and caching for static files
├── worker/index.js               Cloudflare entry: routing, CSP nonce, backend bridge, redirects, cron
├── tools/                        pages.js (admin page files) · catalog.js (build the catalogue files) ·
│                                 catalog-photos.js (add photos named by SKU)
├── tests/                        api/ (backend), seo/ (search-engine parity), e2e/ (browser), support/ (mocks)
├── docs/                         guides (section 11); docs/archive/ = earlier update reports
├── next.config.ts  open-next.config.ts  tsconfig.json
├── wrangler.jsonc                Cloudflare Worker settings (bindings, build command, non-secret vars)
├── server.js                     Express backend on Node.js (local development)
├── .env.example  .dev.vars.example   settings templates (copy, never commit the copies)
└── package.json  package-lock.json
```

★ = the files you are most likely to edit (section 9).

> The approved plan put the storefront in a `storefront/` folder. It lives in `src/` at the top level instead, so
> Next.js uses the existing `public/` folder (admin panel, images, fonts) directly and one build produces one Worker,
> with no copying between folders and no second `package.json`.

## 3. Run it on your computer

Needs **Node.js 20.9+ (22 recommended)** and **PostgreSQL 13+**. Full walkthrough: `docs/LOCAL_DEVELOPMENT.md`.

```bash
npm install
```

Create the local database once (in `psql` as `postgres`):

```sql
CREATE ROLE zeekaboo LOGIN PASSWORD 'zeekaboo';
CREATE DATABASE zeekaboo OWNER zeekaboo ENCODING 'UTF8';
```

```bash
cp .env.example .env
cp .dev.vars.example .dev.vars
npm run migrate
npm run seed
npm run create-admin -- you@example.com "a-long-password" "Your Name"
```

Then choose:

| Command | What runs | Address | Use it for |
|---|---|---|---|
| `npm run dev` | the real Cloudflare runtime (workerd): Worker + backend + built storefront | http://localhost:8787 | checking everything as it will run live (rebuilds the storefront on start, ~1 min) |
| `npm run dev:node` **and** `npm run dev:web` (two terminals) | Express on :3000 + Next.js dev server on :3001 (instant reload) | http://localhost:3001 | working on pages and styles |

For `dev:web`, keep `BASE_URL=http://localhost:3001` in `.env` and open **localhost** (not 127.0.0.1), so the
backend accepts the browser's form submissions.

## 4. Settings and secrets

**Secrets** (never in GitHub): Cloudflare → Workers & Pages → your Worker → Settings → Variables and Secrets → Add →
type **Secret**. Locally: `.dev.vars` (for `npm run dev`) or `.env` (for the Node.js tools).

| Name | Needed | What |
|---|---|---|
| `SESSION_SECRET` | **yes** | 32+ random characters; protects logins |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | first launch | owner account, created on the first visit if no admin exists. Delete `ADMIN_PASSWORD` afterwards |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ORDER_NOTIFY_EMAIL` | for emails | order emails, sign-up / login codes, password reset (`docs/NOTIFICATIONS.md`) |
| `PAYFAST_MERCHANT_ID`, `PAYFAST_SECURED_KEY` | for online payment | from PayFast (`docs/PAYMENT_GATEWAYS.md`) |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_*` | optional | WhatsApp order messages |

**Not secret** – in `wrangler.jsonc` → `vars`: `BASE_URL` (the live address), `NODE_ENV`, `STORAGE_DRIVER=r2`,
`TRUST_PROXY`, `UPLOAD_MAX_MB`, `SMTP_PORT`, `SMTP_SECURE`, `PAYFAST_MODE` (`sandbox` / `live`),
`PAYFAST_MERCHANT_NAME`.

**Cloudflare resources** (bindings in `wrangler.jsonc`): `HYPERDRIVE` (Neon connection), `UPLOADS` (R2 bucket
`zeekaboo-uploads`), `IMAGES` (Cloudflare Images, resizes uploads), `ASSETS` (static files). The storefront has no
keys or passwords of its own.

Without SMTP the shop still works: accounts are created without an email code and no emails are sent. Without the
PayFast secrets the online-payment option is shown as "coming soon" and cannot be chosen.

## 5. Database (Neon)

**Version 6 needs one database update**: `database/migrations/009_catalog_v6.sql`. It only adds tables and columns
(brands, product types, specifications, photo descriptions, wish lists) and changes no existing data. Run it once:
Neon → SQL Editor → paste the file → Run (or `DATABASE_URL=… npm run migrate`). Until it is run the shop keeps working;
brands, types, specifications and account wish lists simply stay hidden.

**Starter catalogue** (optional, 216 toys): Neon → SQL Editor → paste `database/catalog/catalog.sql` → Run (or
`DATABASE_URL=… npm run catalog:import`, `-- --hidden` to add them hidden). Safe to run again; existing products are
never changed. **Read `database/catalog/README.md` first**: prices, stock and facts must be checked, and photos added.

New database: Neon → SQL Editor → run all of `database/setup.sql` (includes 009), then `database/seed.sql` (or, from
your computer with `DATABASE_URL` set: `npm run migrate` then `npm run seed`). Give Hyperdrive Neon's **direct** connection string
(connection pooling **off**, `?sslmode=require`). Details: `docs/POSTGRESQL.md`, `docs/CLOUDFLARE_DEPLOYMENT.md`.

Future schema changes go in a new numbered file in `database/migrations/`; `npm run migrate` applies only the files
not applied yet. Never run `DROP`, `TRUNCATE` or `DELETE` on the live database without a backup
(Neon → Branches → create a branch first).

## 6. Deploy to Cloudflare

The Worker deploys automatically from GitHub (**Workers Builds**). Settings in Cloudflare → Workers & Pages → your
Worker → Settings → Build:

| Setting | Value |
|---|---|
| Git repository / branch | your repository, `main` |
| Build command | *(empty)* |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |
| Build variable (Settings → Build → Variables) | `NODE_VERSION` = `22` (Next.js 16 needs Node.js 20.9 or newer) |

`npx wrangler deploy` runs the build in `wrangler.jsonc` itself:
`node tools/pages.js && npx opennextjs-cloudflare build` (admin pages, then the storefront into `.open-next/`), then
uploads the Worker and the static files. Cloudflare installs the packages from `package-lock.json` first.

From your computer instead (after `npx wrangler login`):

```bash
npm run build     # checks + full build + bundle into dist/ without uploading
npm run deploy    # checks + build + upload
```

After a deploy: open `/healthz` (`{"ok":true,"database":"ok"}`), the home page, a product, `/admin/`.
First-time setup of a new Cloudflare account, the domain and PayFast: `docs/CLOUDFLARE_DEPLOYMENT.md`.
Moving the live site safely, with rollback: `docs/LIVE_DEPLOYMENT.md`.

**Rollback:** Workers & Pages → your Worker → Deployments → choose the previous version → **Rollback**. Version 5
works with a database that has migration 009 (it ignores the new columns), so rolling back the Worker is enough.

## 7. Updating through GitHub

Every commit to `main` deploys the site.

- **Best: GitHub Desktop or git** (no file limits): edit, commit, push. Work on a separate branch and merge into
  `main` when it is ready; Workers Builds can also build preview versions of other branches.
- **GitHub website**: fine for editing one file (✏️ → Commit). Uploading a whole new version through the website is
  limited to **100 files per upload**; this project has about 310 files, so upload folder by folder
  (`docs/LIVE_DEPLOYMENT.md`, Step 5), or use GitHub Desktop.
- Never upload `node_modules/`, `.next/`, `.open-next/`, `.wrangler/`, `dist/`, `.env` or `.dev.vars`
  (`.gitignore` already excludes them).

## 8. Tests

The tests run against a **local** server only (they refuse any other address) with a local stand-in for the email
server and PayFast (`tests/support/mocks.mjs`). Setup: `tests/README.md`.

```bash
npm run test:mocks     # terminal 1: stand-in email server (2525) and PayFast (4010)
npm run dev            # terminal 2: the site on 127.0.0.1:8787 with the test .dev.vars from tests/README.md
npm test               # backend: store, accounts, admin, payments, rate limits, catalogue v6 (46 tests)
npm run test:seo       # search-engine parity with the site before the redesign (37 addresses)
npm run test:e2e       # 13 browser journeys at phone / tablet / laptop widths, fails on any console or CSP error
npm run typecheck      # TypeScript
npm run check          # syntax, required files, links, settings
```

`TEST_DATABASE_URL=postgresql://…local… npm test` also checks that the catalogue importer adds nothing the second time.
The e2e tests need Playwright with Chromium (`npm i -D playwright && npx playwright install chromium` if your
computer doesn't have it).

## 9. Editing the website

| What | Where |
|---|---|
| Products, categories, prices, stock, photos, coupons, home slides, information page texts, announcements, delivery fees, payment options, contact details, social links, home videos and figures | **Admin panel** (`/admin/`) – no code needed |
| Brands (logo, "Shop by brand" on the home page), a product's brand, type, key features, specifications, search words, search-engine title, photo descriptions | **Admin panel** → Brands, and the product form ("Product page details") |
| Product photos for many toys at once | Admin → Products → Import → photos named by SKU (`ZKC-BT-01.jpg`, `ZKC-BT-01-2.jpg`…) |
| The starter catalogue (before importing it) | `database/catalog/products.js`, then `npm run catalog:build` (see `database/catalog/README.md`) |
| Toy illustrations shown until a photo is added | `src/lib/art.ts` (and `public/assets/js/art.js` for the admin previews) |
| Colours, fonts, corner rounding, shadows | `src/styles/tokens.css` |
| Order of the home page sections, hero slides, footer links, newsletter texts, search placeholder, sample reviews, default videos | `src/lib/site.ts` |
| Look of one area | `src/styles/home.css` (home), `layout.css` (header, drawers, footer), `pages.css` (shop, product, checkout, order, account, information pages), `components.css` (buttons, cards, forms) |
| A page's content or layout | `src/app/<address>/page.tsx` and the components it uses in `src/components/` |
| A new information page | Admin → Pages → Add page; it appears at `/page/<link-name>` automatically |
| Page addresses / old-address redirects | `public/assets/js/addresses.js` (shared by Worker, backend and admin) |
| Search-engine titles and descriptions | `backend/services/seo.js` (store-wide: Admin → Settings → SEO) |
| Admin panel | `public/assets/js/admin/…`, `public/assets/css/admin/…`; list of admin pages: `tools/pages.config.json`, then `npm run pages` |
| Security headers | `worker/index.js` (storefront CSP) and `public/_headers` (static files, admin) – keep them in step |

After editing: `npm run typecheck`, try it with `npm run dev:web` (or `npm run dev`), commit.

## 10. Maintenance

- **Health**: `/healthz` answers `{"ok":true,"database":"ok"}`; logs in Workers & Pages → your Worker → Observability.
- **Backups**: Neon keeps point-in-time history; before any manual database work create a Neon branch. Download
  orders as CSV from Admin → Orders. Photos are in the R2 bucket.
- **Updating packages** (every few months): `npm outdated`, update in a branch with `npm install <name>@latest`,
  then run all tests (section 8) before merging. Keep TypeScript on 5.x until OpenNext supports TypeScript 7.
- **Secrets**: rotate `SESSION_SECRET` if it may have leaked (everyone is logged out); remove `ADMIN_PASSWORD`
  after the first login; to reset an admin password set `ADMIN_RESET=true` with a new `ADMIN_PASSWORD`, open the site
  once, then delete both.
- **Hourly job**: Cron Trigger `17 * * * *` (cancels unpaid online orders after 24 h, removes expired sessions).

## 11. More guides

| Guide | |
|---|---|
| `docs/CLOUDFLARE_DEPLOYMENT.md` | first setup: Neon, Hyperdrive, R2, GitHub, secrets, domain, PayFast |
| `docs/LIVE_DEPLOYMENT.md` | moving the live zeekaboo.com safely, with checks and rollback |
| `docs/LOCAL_DEVELOPMENT.md` | running everything on your computer |
| `docs/V6_REPORT_DEC17.md` | version 6: live-site inspection, what changed, catalogue and photos, test results, limitations |
| `docs/MODERNIZATION_REPORT_DEC17.md` | what version 5 changed, test results, what still needs checking with real accounts |
| `docs/ADMIN_GUIDE.md`, `docs/OPERATIONS_GUIDE.md` | using the admin panel, daily operations |
| `docs/PAYMENT_GATEWAYS.md`, `docs/NOTIFICATIONS.md`, `docs/POSTGRESQL.md` | PayFast, email / WhatsApp, database |
| `docs/AUDIT_PHASE1_DEC17.md`, `docs/ARCHITECTURE_DECISION_DEC17.md`, `docs/MIGRATION_PLAN_DEC17.md` | the audit and the approved plan for version 5 |
| `docs/archive/` | earlier update reports and the old Node.js (Hostinger) hosting guide |
