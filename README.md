# Zeekaboo – Online Toy Store

The Zeekaboo shop: storefront, customer accounts, checkout, payments and an admin panel. This version is
ready for **Cloudflare** and still runs on any normal **Node.js** server. The design, pages and business logic
are the same as before.

- **Frontend:** plain HTML, CSS and JavaScript in `public/`. No React or other framework, and no build step. Every file you edit is the file the browser loads.
- **Backend:** Node.js + Express in `backend/`. All API routes, checkout, payments, accounts and admin logic.
- **Database:** **PostgreSQL** (`database/`). Same schema, transactions and queries as before. On Cloudflare the app connects to your PostgreSQL through **Hyperdrive**.
- **Photos:** stored in a **Cloudflare R2** bucket on Cloudflare, or in a folder / the database on a Node.js server.

**New in this version (December 2026)**
- Announcement bar: one solid colour (the Zeekaboo dark purple) instead of the multicolour gradient.
- Sticky header: logo, search, icons and the category menu stay at the top while scrolling.
- Category menu: left/right arrows and slow automatic scrolling (pauses while a visitor uses it).
- Home banner: plays by itself every 6 seconds, keeps playing after arrows, dots or swipes, and rests while the mouse is over it.
- "Top picks": always two full rows (products marked Top pick first).
- Checkout: 1 Contact (first/last name, email, mobile) · 2 Shipping address for Pakistan (province, city, area, street,
  house/flat, postal code, delivery instructions) · 3 Shipping method · 4 Payment method with icons and instructions:
  **Cash on Delivery**, **Debit/credit card or wallet (PayFast)**, **Bank transfer** (shows your account details) · order summary that stays in view.
- Setup without a terminal: `database/setup.sql` + `database/seed.sql` for Neon's SQL editor, and the first admin is created
  from the `ADMIN_EMAIL` / `ADMIN_PASSWORD` secrets. Step-by-step: `docs/CLOUDFLARE_DEPLOYMENT.md`.

| Document | What's in it |
|---|---|
| `README.md` (this file) | Architecture, folder map, **where to edit each part of the site**, backend, PostgreSQL, settings |
| **`docs/LIVE_DEPLOYMENT.md`** | **A-to-Z guide for going live on zeekaboo.com: old vs new deployment, backups, Neon, GitHub upload, secrets, moving the domain, SSL, payments, testing, rollback, future updates** |
| **`docs/UPDATE_DEC15_PART3_REPORT.md`** | **15 Dec 2026 update, part 3: premium look, photo viewer, checkout payment, logo loader, reviews, SEO, email OTP – files, database steps, tests** |
| **`docs/INCIDENT_2026-12-16_REPORT.md`** | **16 Dec 2026: why the home page showed "Something went wrong" (log analysis, root cause, fix, how the API works, env vars, tests)** |
| **`docs/OPERATIONS_GUIDE.md`** | **How to check the site and API, read logs, check settings, deploy, verify, roll back, back up and monitor** |
| **`docs/UPDATE_DEC15_PART6_REPORT.md`** | **15 Dec 2026 update, part 6: pink bar fixed, category menu arrows / auto-scroll on every screen size, home page sections rearranged (Shop by age, All toys), automatic reviews slider – files, steps, tests** |
| **`docs/UPDATE_DEC16_PART7_REPORT.md`** | **16 Dec 2026 update, part 7: 3 hero slides, Trending removed, "Zeekaboo delivers" and "Zeekaboo in numbers" fixed, header / category menu aligned (location icon removed), one logo loader, faster loading (version tags + caching) – files, steps, tests** |
| **`docs/UPDATE_DEC17_PART8_REPORT.md`** | **17 Dec 2026 update, part 8: category menu arrows + scrolling on every screen size, compact Shop by age, Zeekaboo delivers without duplicates, 10 labelled sample reviews, "Watch & discover" toy videos, numbers without categories – files, steps, tests** |
| **`docs/UPDATE_DEC15_PART5_REPORT.md`** | **15 Dec 2026 update, part 5: hero slider fixed for every slide, clean SEO addresses (/product/…, /category/…), footer (white logo, no COD label), more home sections, review form, logo loader, admin login guide – files, steps, tests** |
| **`docs/UPDATE_DEC15_PART4_REPORT.md`** | **15 Dec 2026 update, part 4: faster loading, WhatsApp ordering removed, brand colours, designed slides and banners, product import (CSV + photos by SKU), reviews, videos, footer wordmark, checkout cart fix – files, database steps, tests** |
| **`docs/UPDATE_DEC15_PART2_REPORT.md`** | **15 Dec 2026 update, part 2: readability, premium cards, duplicates removed, WhatsApp, product page, Contact page form – files, GitHub steps, tests** |
| **`docs/UPDATE_DEC15_REPORT.md`** | **15 Dec 2026 update: menu, filters, footer, newsletter, numbers section, card payment options – changed files, GitHub steps, payment and test report** |
| `docs/PROJECT_REPORT.md` | What the project contains, every added/changed file, issues fixed, test results, what you still have to configure |
| `docs/CLOUDFLARE_DEPLOYMENT.md` | Step-by-step Cloudflare deployment, Hyperdrive, R2, secrets, domain, SSL, troubleshooting |
| `docs/LOCAL_DEVELOPMENT.md` | Running the site on your computer (Cloudflare preview or plain Node.js) |
| `docs/POSTGRESQL.md` | PostgreSQL setup, hosted PostgreSQL providers, backups, copying data from MySQL |
| `docs/HOSTINGER_DEPLOYMENT.md` | Alternative: running the same project as a Node.js app on Hostinger (needs external PostgreSQL) |
| `docs/ADMIN_GUIDE.md` | How to use every admin section |
| `docs/PAYMENT_GATEWAYS.md` | COD, bank transfer, PayFast setup and verification |
| `docs/NOTIFICATIONS.md` | Order emails (SMTP) and optional WhatsApp messages |

Contents: [1 Architecture](#1-architecture) · [2 Folder structure](#2-folder-structure) · [3 Editing the website](#3-editing-the-website-where-is-what) · [4 Adding a page](#4-adding-a-new-page) · [5 Backend](#5-backend) · [6 PostgreSQL](#6-postgresql) · [7 Cloudflare](#7-cloudflare) · [8 Settings](#8-environment-variables-and-secrets) · [9 Commands](#9-commands) · [10 Limits](#10-limits-and-things-to-know) · [11 Troubleshooting](#11-troubleshooting)

---

## 1. Architecture

```
                    Browser
                       │  https://zeekaboo.com
                       ▼
        ┌────────── Cloudflare (DNS + SSL + CDN) ──────────┐
        │                                                   │
        │  Workers Static Assets  ── public/  (HTML, CSS, JS, fonts, images: served directly, cached)
        │          │ anything that is not a file, and always /api/* and /pay/*
        │          ▼
        │  Worker  (worker/index.js)  →  the SAME Express app (backend/app.js)
        │          │            │                │
        │     Hyperdrive     R2 bucket       Images binding
        │   (connection pool) (uploaded photos) (resize → WebP)
        └──────────┼────────────────────────────────────────┘
                   ▼
        Your PostgreSQL database (hosted outside Cloudflare: Neon, Supabase, AWS RDS, a VPS…)
```

**Why this design.** Cloudflare Workers do not run a permanent Node.js server. They start the code for each
request. Cloudflare now supports Express inside a Worker (the `nodejs_compat` flag and `httpServerHandler` from
`cloudflare:node`), so the existing Express app, routes, controllers and services are reused as they are. They
were not rewritten in another framework. Only the parts that assumed a permanent server were changed:

| Assumed a permanent server | On Cloudflare |
|---|---|
| `app.listen()` / `node server.js` | `worker/index.js` hands each request to the Express app |
| One database pool for the whole server | One small pool per request through **Hyperdrive** (Hyperdrive does the real pooling and keeps connections warm near your database). `backend/db/index.js` |
| `setInterval` jobs (cancel unpaid orders, clean sessions) | A **Cron Trigger** every hour → `runScheduledJobs()` in `backend/app.js` |
| Uploaded photos in a local `uploads/` folder | **R2** bucket (`backend/services/storage.js`), served at `/uploads/...` |
| `sharp` for resizing photos (native code, can't run on Workers) | **Cloudflare Images** binding (resize + WebP). Without it, photos are stored as uploaded |
| `express.static` and helmet headers on every file | Cloudflare serves `public/` directly. Security headers and caching are in `public/_headers` |
| Emails / WhatsApp sent "in the background" | Same code. `backend/platform.js` keeps the Worker alive until they finish (`waitUntil`) |
| In-memory rate-limit store with a timer | A timer-free store (`backend/middleware/rate-limit.js`). Add a Cloudflare rate-limiting rule as well (see section 10) |

The same project still runs with `npm start` on any Node.js host. `backend/platform.js` detects where it runs.

**The database is still PostgreSQL.** Hyperdrive is not a database. It is a connection pooler and cache in front
of *your* PostgreSQL, so you still need a PostgreSQL database hosted somewhere (section 6).

**How a page is drawn.** Each HTML file is a small shell. It loads `/api/boot.js` (store settings, categories and
banners from the database), then the JavaScript files that draw the header, the page content and the footer. After
that the page uses `/api/...` for products, cart prices, orders and accounts. The admin pages use `/api/admin/...`,
and every admin request needs an admin login.

---

## 2. Folder structure

```
Zeekaboo-Website/
├── README.md                      This guide
├── package.json                   Packages and commands (npm run …)
├── wrangler.jsonc                 Cloudflare configuration (Worker, static files, Hyperdrive, R2, Images, cron, settings)
├── .env.example                   Every setting explained (Node.js server, scripts)
├── .dev.vars.example              Settings for the local Cloudflare preview (copy to .dev.vars)
├── server.js                      Starts the site as a normal Node.js server (npm start)
│
├── worker/                        ← CLOUDFLARE ENTRY
│   ├── index.js                   Hands requests to Express, runs the hourly cron job
│   └── stubs/sharp.js             Placeholder for the "sharp" image library (not available on Workers)
│
├── public/                        ← THE WEBSITE (everything the browser downloads)
│   ├── _headers                   Cloudflare: security headers + cache times for the files
│   ├── index.html                 Home page
│   ├── robots.txt
│   ├── pages/                     Store pages (shop, category, product-details, checkout, order, order-tracking,
│   │                              about, contact, privacy-policy, terms-conditions, shipping, returns, page,
│   │                              login, register, forgot-password, reset-password, account, 404)
│   ├── admin/                     Admin panel pages (index = login, dashboard, orders, order, products, product-edit,
│   │                              inventory, categories, customers, customer, coupons, pages, settings, users, account)
│   └── assets/
│       ├── css/store/             Store styles: theme (colours, fonts, widths) · base · header · home · products · cart ·
│       │                          checkout · order · pages · footer · responsive · account · unused-quick-view
│       ├── css/admin/             Admin styles: admin-theme · admin-base · admin-layout · admin-components ·
│       │                          admin-login-toast · admin-responsive · admin-dialogs · admin-extra
│       ├── js/site-config.js      ★ Easy settings: home section order, header buttons, footer links, texts
│       ├── js/brand.js            Logo (SVG) and brand colours used by the scripts
│       ├── js/art.js              Toy illustrations (SVG) used instead of photos
│       ├── js/links.js            Short links (/shop, /p/teddy…) → page files
│       ├── js/site.js · admin-site.js · autosubmit.js
│       ├── js/store/
│       │   ├── core.js            Shared helpers (Z.esc, Z.money, Z.api…)
│       │   ├── cart.js            Cart (kept in the browser, prices re-checked by the server)
│       │   ├── components/        ★ Header, footer and other parts shown on every page:
│       │   │                        announcement-bar · header · category-menu · footer · cart-drawer
│       │   ├── layout.js          Puts the components together on every page
│       │   ├── product-card.js    The product card used in every grid
│       │   ├── navigation.js      Search box, menus, links
│       │   ├── sections/home/     ★ Home page sections, one file each:
│       │   │                        hero (slider) · trust · shop-by-age · shop-by-category · top-picks · new-arrivals · visit-store
│       │   ├── pages/             One file per page type: home · shop · product · checkout · order · track · content-page · account
│       │   └── main.js            Starts the page
│       ├── js/admin/              core · layout · views/ (one file per admin section)
│       ├── fonts/                 Nunito + Fredoka (self-hosted, fonts.css)
│       ├── images/  icons/        Logo, mark, favicon
│
├── backend/                       ← THE SERVER (Express)
│   ├── app.js                     Builds the Express app: security, sessions, routes, scheduled jobs
│   ├── platform.js                Detects Node.js vs Cloudflare, holds the Cloudflare bindings, background tasks
│   ├── config/index.js            Reads the environment variables
│   ├── db/                        PostgreSQL connection (pg + Hyperdrive), migrations runner, session store, sample data
│   ├── middleware/                security (headers + CSRF) · auth (admin/owner/customer) · rate limits · uploads · errors
│   ├── routes/                    store · customer · admin · payments · site (pages, short links, /uploads, sitemap, 404)
│   ├── controllers/               store · customer · payments · admin/ (auth, dashboard, products, categories, inventory,
│   │                              orders, customers, coupons, pages, settings, users)
│   ├── services/                  orders · inventory · customers · catalog · banners · settings · storage (R2/local/database) ·
│   │                              mailer · notifications · whatsapp · payments/ (index, payfast)
│   ├── utils/                     helpers · errors · image-sniff (checks uploaded images without native libraries)
│   └── scripts/                   migrate · seed · create-admin · check · migrate-from-mysql
│
├── database/
│   ├── migrations/001_schema.sql  Tables, keys, indexes (applied by "npm run migrate", or at start on Node.js)
│   ├── schema.sql                 Same schema, to run by hand with psql
│   ├── mysql/                     The old MySQL schema (reference only, not used)
│   └── seed/*.json                Sample categories, products, pages, banners, settings
│
├── tools/
│   ├── pages.js                   Writes the HTML page files (npm run pages / npm run new-page)
│   └── pages.config.json          ★ Which CSS and JS files each page loads, page titles and descriptions
│
└── docs/                          Guides (see the table above)
```

Not in the ZIP, made automatically: `node_modules/` (npm install), `.wrangler/` (local preview data), `dist/` (npm run build), `uploads/` (local photos on Node.js).

---

## 3. Editing the website: where is what

There is **no build step for the website**. Edit a file in `public/` and reload the browser. With `npm run dev`
the preview picks up the change at once. Files marked ★ above are the ones you will edit most.

**Content vs. layout.** Products, categories, prices, stock, home page slides (banners), information page text, the
announcement text, phone, address, WhatsApp number, social links, delivery fees and payment options are **content**.
Change them in the **admin panel** (`/admin/`). No code needed. Everything below is about **layout, design and
behaviour**.

### Quick map

| I want to change… | Edit this file |
|---|---|
| Colours, fonts, page width, side padding | `public/assets/css/store/theme.css` (admin: `css/admin/admin-theme.css`) |
| Order of the home page sections, or hide one | `public/assets/js/site-config.js` → `homeSections` |
| Header buttons (store, track, account), search placeholder | `site-config.js` → `headerButtons`, `searchPlaceholder` |
| Header HTML (logo, search, buttons) | `public/assets/js/store/components/header.js` · styles `css/store/header.css` |
| Announcement bar at the very top | `components/announcement-bar.js` (the text itself: Admin → Settings) · `header.css` |
| Category menu under the header (arrows, auto-scroll speed `SPEED`) | `components/category-menu.js` · `site-config.js` → `allToysLink` · `header.css` (`.cats`, `.cbtn`) |
| Footer columns and links | `site-config.js` → `footerHelpLinks`, `footerShopCount`, `footerFollowExtraLinks` · HTML `components/footer.js` · styles `css/store/footer.css` |
| Green "WhatsApp" band above the footer | `site-config.js` → `whatsappBand` · `components/footer.js` |
| Floating WhatsApp button | `site-config.js` → `floatingWhatsappMessage` · `components/footer.js` |
| Cart drawer (slide-out cart) | `components/cart-drawer.js` · `css/store/cart.css` · logic `store/cart.js` |
| Hero / banner slider | `js/store/sections/home/hero.js` (slide themes; `AUTOPLAY_MS` = time per slide) · slides: Admin → Settings → Home page slides · styles `css/store/home.css` |
| "Shop by age" cards | `sections/home/shop-by-age.js` · `home.css` |
| "Shop by category" grid | `sections/home/shop-by-category.js` · `home.css` |
| "Top picks" / "New arrivals" product rows | `sections/home/top-picks.js`, `new-arrivals.js` · `css/store/products.css` |
| Trust strip (delivery, COD, …) | `sections/home/trust.js` · `home.css` |
| "Visit our store" block | `sections/home/visit-store.js` · `home.css` |
| Product card (used in every grid) | `js/store/product-card.js` · `css/store/products.css` |
| Shop / category / search page, filters, sorting | `js/store/pages/shop.js` · `products.css` |
| Product details page | `js/store/pages/product.js` · `products.css` |
| Checkout (sections, fields, payment options and their instructions) | `js/store/pages/checkout.js` · `css/store/checkout.css` · payment names: `js/store/core.js` → `Z.METHOD` · checks on the server: `backend/services/orders.js` → `createOrder` |
| Order confirmation / tracking | `js/store/pages/order.js`, `track.js` · `css/store/order.css` |
| Login, register, my account | `js/store/pages/account.js` · `css/store/account.css` |
| About, contact, policy pages | Text: Admin → Pages. Layout: `js/store/pages/content-page.js` · `css/store/pages.css` |
| 404 / "nothing here" message | `js/store/navigation.js` → `notFound()` · `css/store/pages.css` |
| Mobile / tablet layout | `css/store/responsive.css` (breakpoints listed at the top of `theme.css`) |
| Buttons, inputs, general typography | `css/store/base.css` |
| Logo | `public/assets/images/logo.svg`, `mark.svg`, and `js/brand.js` (inline logo) |
| Toy illustrations | `public/assets/js/art.js` |
| Admin panel sections | `js/admin/views/<section>.js` · layout/sidebar `js/admin/layout.js` · styles `css/admin/*` |
| Which page draws what (page addresses) | `js/store/navigation.js` → `render()`, `js/links.js`, `js/site.js` |
| Which CSS/JS files a page loads, page titles | `tools/pages.config.json`, then `npm run pages` |

### Styling

- **`theme.css` is loaded first on every page.** It holds the variables the other files use: colours (`--pink`, `--gold`,
  `--teal`, `--ink`…), fonts (`--font-body`, `--font-heading`, `--font-display`, `--font-ui`), `--page-width` and
  `--page-side`. Changing a value there changes it everywhere.
- **Fonts:** the files are in `assets/fonts/` and declared in `fonts.css`. To use another font, add its files and
  `@font-face` to `fonts.css`, then change the `--font-*` variables.
- **Breakpoints:** the `@media` rules are in `responsive.css`, `checkout.css` and `account.css`. The widths are listed at the top of `theme.css`.
- **Animations:** slider and hover animations are in `home.css` and `products.css` (`@keyframes`, `transition`). All
  animations switch off for visitors who ask for reduced motion.
- **Buttons and cards:** `.btn` styles are in `base.css`, product cards in `products.css`, home page cards in `home.css`.
- **Caching:** files under `/assets/` are cached by browsers for 1 hour (`public/_headers`). After a change, visitors
  see it within an hour, or at once after a hard refresh. To cache longer, raise `max-age` in `_headers`.

### Home page sections (add, remove, reorder)

The home page is put together from `site-config.js` → `homeSections`:

```js
homeSections: ['hero', 'trust', 'shopByAge', 'shopByCategory', 'topPicks', 'newArrivals', 'visitStore'],
```

- **Reorder:** change the order of the names.
- **Remove:** delete a name (the file can stay).
- **Add a new section:**
  1. Copy `public/assets/js/store/sections/home/visit-store.js` to e.g. `gift-ideas.js`. Change the name it registers
     (`Z.homeSections.giftIdeas = (d) => \`<section class="wrap">…</section>\``) and its HTML. `d` gives you
     `d.featured`, `d.fresh` (product lists), `d.card(product)` (product card HTML), `d.CATS` (categories), `d.S` (store settings).
  2. Add the file to `tools/pages.config.json` (home page `scripts`, before `store/pages/home`) and run `npm run pages`.
  3. Add `'giftIdeas'` to `homeSections` where it should appear. Add its styles to `home.css`.

### Header, footer, navigation

These are drawn by `js/store/components/*.js` and assembled by `js/store/layout.js` on every store page, so one
change updates every page. Most link lists and texts are in `site-config.js`. Short links such as `/shop`,
`/c/<category>`, `/p/<product>`, `/page/<page>`, `/track` and `/account` work everywhere (`links.js` turns them into page files).

### Functionality

| Feature | Browser side | Server side |
|---|---|---|
| Products, categories | `store/pages/shop.js`, `product.js`, `product-card.js` | `services/catalog.js`, `controllers/store.controller.js` |
| Search and filters | `store/pages/shop.js`, `navigation.js` | `services/catalog.js` (query building) |
| Cart | `store/cart.js`, `components/cart-drawer.js` | prices checked in `services/orders.js` |
| Checkout, coupons, delivery fees | `store/pages/checkout.js` | `services/orders.js`, `services/settings.js` |
| Payments | `store/pages/checkout.js`, `order.js` | `services/payments/`, `routes/payments.routes.js` |
| Customer accounts | `store/pages/account.js` | `controllers/customer.controller.js`, `services/customers.js` |
| Admin | `js/admin/views/*.js` | `controllers/admin/*.js`, `routes/admin.routes.js` |
| Photos | admin views | `services/storage.js`, `middleware/upload.js` |
| Emails, WhatsApp | – | `services/mailer.js`, `notifications.js`, `whatsapp.js` |

---

## 4. Adding a new page

**An information page** (text you edit in the admin panel, e.g. "Gift guide"): in Admin → Pages → "+ Add page"
create it with the link name `gift-guide`. It works straight away at `/page/gift-guide` (drawn by `pages/page.html`).
To also give it its own file address, `/pages/gift-guide.html`:

```
npm run new-page -- gift-guide "Gift guide"
```

This creates `public/pages/gift-guide.html`, adds it to `tools/pages.config.json`, and registers it in `js/links.js` and
`backend/routes/site.routes.js` so `/page/gift-guide` links open the new file and it appears in the sitemap. Link to it as
`/page/gift-guide` (for example in `site-config.js` → `footerHelpLinks`).

**A page with its own layout** (e.g. a "Gift finder" at the short address `/gift-finder`). Four small edits:

1. **Page script:** create `public/assets/js/store/pages/gift-finder.js`. Copy `track.js` as a starting point; it
   defines a function that fills `Z.app.innerHTML` and registers it, e.g. `Z.giftFinder = giftFinder;`.
2. **Page file:** add to `storePages` in `tools/pages.config.json`:
   `{ "file": "pages/gift-finder.html", "page": "gift-finder", "scripts": ["store/pages/gift-finder"], "comment": "Gift finder" }`
   and run `npm run pages`. It writes the HTML file with the shared CSS, header and footer, and lists any missing files.
3. **Address:** in `public/assets/js/site.js` → `path()` add `case 'gift-finder': return '/gift-finder';`, and in
   `public/assets/js/links.js` → `toFile()` add `else if (path === '/gift-finder') file = 'pages/gift-finder.html';`.
4. **Draw it:** in `public/assets/js/store/navigation.js` → `render()` add
   `else if (path === '/gift-finder') await Z.giftFinder();`.

Styles: add them to an existing CSS file, or create `css/store/gift-finder.css` and add `"gift-finder"` to `storeCss`
in `pages.config.json` (then `npm run pages`). Add a menu link with `href="/gift-finder"` in `site-config.js` or a component.

`npm run pages` rewrites every HTML file from `pages.config.json`. Change titles, descriptions or the CSS/JS lists
there rather than in the HTML files, so they stay in step.

---

## 5. Backend

The backend is unchanged in behaviour from the previous version. Request flow: `routes/*.routes.js` →
`middleware/` (CSRF, auth, rate limits, uploads) → `controllers/` → `services/` → `db/` (PostgreSQL).

- **API:** `/api/boot.js`, `/api/products`, `/api/cart/quote`, `/api/orders`, `/api/track`, `/api/pages/:slug`, `/api/account/*` (customers), `/api/admin/*`, `/pay/*` (PayFast).
- **Security:** bcrypt passwords; sessions stored in PostgreSQL with HttpOnly, SameSite=Lax and Secure cookies; owner and staff roles; parameterised SQL;
  server-side validation; escaped output; Content Security Policy and other security headers (helmet for API responses, `public/_headers` for files);
  CSRF header and Origin check; rate limits; checked image uploads; private bank-transfer screenshots; PayFast signatures checked.
- **Stock:** taken at order time with row locks. Returned on cancel or on refund if you choose. Unpaid online orders are cancelled after 24 h (hourly job).
- **First admin:** `npm run create-admin -- you@example.com "a-long-password" "Your Name"` (works against any PostgreSQL, including the live one).
  There are no built-in or demo accounts.

## 6. PostgreSQL

The app needs a **PostgreSQL 13+ database that Cloudflare can reach over the internet**, for example **Neon**,
**Supabase**, **AWS RDS / Aurora**, **Google Cloud SQL**, **Azure**, **DigitalOcean**, **Render**, or PostgreSQL on your
own VPS. Hostinger's shared/cloud web hosting only offers MySQL, so it can't host this database. See `docs/POSTGRESQL.md`.

- **Create the tables:** `npm run migrate` from your computer with `DATABASE_URL` set to the live database.
  On Cloudflare the app **does not** create tables at start-up, so run this once before the first deploy and again
  after adding a migration. On a Node.js server it also runs automatically at start.
- **Sample data (optional):** `npm run seed` adds the categories, sample products, pages and slides to an *empty* database.
- **Schema changes:** add `database/migrations/002_something.sql` and run `npm run migrate`. Each file runs once, in a transaction.
- **Backups:** your provider's backups, or `pg_dump --format=custom "postgresql://…" > zeekaboo.dump`.
- **Coming from the previous version?** Point the new site at the same database. Nothing changes in it. Photos that
  were stored in the database (`/media/...`) keep working; new uploads go to R2.

## 7. Cloudflare

**Account requirements**

| Service | Used for | Plan |
|---|---|---|
| **Workers** + Static Assets | the site and API | **Workers Paid ($5/month) is needed.** Logins hash passwords with bcrypt, which takes a few hundred ms of CPU. Workers Free allows 10 ms CPU per request, so logins and sign-ups would fail with error 1102 |
| **Hyperdrive** | connection to PostgreSQL | included in Workers plans |
| **R2** | uploaded photos | has a free allowance, then pay per use |
| **Images** (binding) | resizing photos to WebP | free allowance for transformations; optional, remove the `images` block in `wrangler.jsonc` to go without |
| **Cron Triggers** | hourly order clean-up | included |
| DNS + SSL | your domain | free plan is enough |

`docs/CLOUDFLARE_DEPLOYMENT.md` walks through every step **in the browser, without a terminal**: Neon database
(`database/setup.sql`, `database/seed.sql` in its SQL Editor), Hyperdrive, R2 bucket, uploading the project to GitHub,
secrets (`SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, PayFast, email), deploying, admin settings, PayFast, domain and SSL.

If you do use a terminal, the same can be done with:

```
npm install
npx wrangler login
npx wrangler hyperdrive create zeekaboo-db --connection-string="postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require"
#   → paste the id into wrangler.jsonc
npm run cf:r2
npx wrangler secret put SESSION_SECRET            # and the other secrets
DATABASE_URL="postgresql://…" npm run migrate      # create tables in your PostgreSQL
DATABASE_URL="postgresql://…" npm run create-admin -- you@example.com "password" "Your Name"
npm run deploy
```

## 8. Environment variables and secrets

Never put passwords or keys in `wrangler.jsonc`, in `public/` or in Git.

| Where | What goes there |
|---|---|
| `wrangler.jsonc` → `vars` | Non-secret settings for Cloudflare (BASE_URL, STORAGE_DRIVER, PAYFAST_MODE…) |
| `npx wrangler secret put NAME` (or dashboard → Worker → Settings → Variables and Secrets) | Secrets on Cloudflare: `SESSION_SECRET`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ORDER_NOTIFY_EMAIL`, `PAYFAST_MERCHANT_ID`, `PAYFAST_SECURED_KEY`, `WHATSAPP_*` |
| Hyperdrive configuration | The PostgreSQL password (given once to `wrangler hyperdrive create`; the Worker never sees it in its settings) |
| `.dev.vars` (copy of `.dev.vars.example`) | Secrets for the local Cloudflare preview (`npm run dev`) |
| `.env` (copy of `.env.example`) | Node.js server and the scripts (`migrate`, `seed`, `create-admin`) |

`.env`, `.dev.vars` and `.wrangler/` are in `.gitignore` and are never served to browsers. Every setting is explained in `.env.example`.

## 9. Commands

| Command | What it does |
|---|---|
| `npm install` | Installs the packages (including Wrangler, Cloudflare's tool) |
| `npm run dev` | **Cloudflare local preview** at http://localhost:8787 (real Workers runtime, local R2, your local PostgreSQL) |
| `npm run dev:node` | Runs as a plain Node.js server at http://localhost:3000, restarts when backend files change |
| `npm start` | Node.js server (for VPS / Hostinger-style hosting) |
| `npm run build` | Rewrites the pages, checks every file and link, and builds the Cloudflare bundle into `dist/` without deploying |
| `npm run deploy` | Checks, then deploys to Cloudflare |
| `npm run pages` | Rewrites the HTML pages from `tools/pages.config.json` |
| `npm run new-page -- slug "Title"` | Adds an information page |
| `npm run migrate` / `seed` | Creates/updates tables / adds sample data to an empty database |
| `npm run create-admin -- email "password" "Name"` | Creates an owner, or resets that admin's password |
| `npm run migrate-from-mysql` | One-time copy from the old MySQL database |
| `npm run cf:login` / `cf:r2` / `cf:logs` | Wrangler login / create the R2 bucket / live logs of the deployed Worker |

## 10. Limits and things to know

- **Pakistan internet providers:** some (often PTCL) reset connections to `*.workers.dev` / `*.pages.dev` addresses
  (ERR_CONNECTION_RESET, ERR_QUIC_PROTOCOL_ERROR). Use your own domain with HTTP/3 and TLS 1.3 turned off (deployment guide, step 9).
- **What was tested:** everything was tested in Cloudflare's local Workers runtime (`wrangler dev`) and with
  `wrangler deploy --dry-run`, against PostgreSQL through Hyperdrive's local mode, local R2 and the local Images binding.
  It was **not deployed to a real Cloudflare account**, because that needs your account, domain and database.
  Follow `docs/CLOUDFLARE_DEPLOYMENT.md` and check the list at its end after your first deploy.
- **Rate limits** are counted per Worker instance, so on Cloudflare they are weaker than on one server. Add a
  Cloudflare **rate limiting rule** (Security → WAF → Rate limiting rules) for `/api/account/login`, `/api/admin/login`
  and `/api/orders` (for example: more than 10 POST requests a minute from one IP → block for 10 minutes).
- **Emails on Cloudflare** use SMTP from the Worker (port 465 or 587). This worked in the local preview but depends
  on your mail provider accepting connections from Cloudflare. If emails don't arrive, see Troubleshooting.
- **Photos without the Images binding** are stored exactly as uploaded (checked to be real JPEG/PNG/WebP/GIF, up to `UPLOAD_MAX_MB`) and not resized.
- **Product variations** (size/colour with their own stock) are not built. **JazzCash/Easypaisa direct APIs** are
  not built (they work through PayFast). **PayFast** and **WhatsApp** need your merchant/Meta credentials and were
  tested against local stand-ins only.
- The site must run at the root of a domain or subdomain, not in a sub-folder.

## 11. Troubleshooting

| Problem | Fix |
|---|---|
| `Error 1102 Worker exceeded resource limits` on login | You are on Workers Free. Upgrade to Workers Paid |
| `/healthz` shows an error, or pages say "could not load" | Hyperdrive can't reach PostgreSQL: check host, port, password, SSL (`sslmode=require`) and that the database allows connections from the internet. `npx wrangler hyperdrive get <id>`; `npm run cf:logs` |
| `relation "..." does not exist` | Tables not created: `DATABASE_URL=… npm run migrate` |
| Can't log in to admin | `DATABASE_URL=… npm run create-admin -- email "new-password" "Name"` |
| Logged out right after logging in | `BASE_URL` must be your real `https://` address. `SESSION_SECRET` must be set as a secret |
| Photo upload fails | R2 bucket missing (`npm run cf:r2`), or the bucket name in `wrangler.jsonc` is different |
| Changed CSS not visible | Wait up to an hour or hard-refresh (Ctrl/Cmd+Shift+R). Lower `max-age` in `public/_headers` |
| Page blank after adding a script | Open the browser console. Usually a missing file: run `npm run pages`, which lists missing files |
| `npm run dev` can't connect to the database | Set `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` (docs/LOCAL_DEVELOPMENT.md) |
| Emails don't arrive (Cloudflare) | Check `npm run cf:logs` for SMTP errors. Try port 587 with `SMTP_SECURE=false`, or a provider such as Brevo, Mailgun or SendGrid SMTP |

More in `docs/CLOUDFLARE_DEPLOYMENT.md` → Troubleshooting.
