# Zeekaboo – proposed architecture and migration plan (for review, 17 Dec 2026)

**Status: proposal only. No code, database, secret or Cloudflare setting has been changed. Implementation starts only after you approve.**

This plan follows the Phase 1 audit (`docs/AUDIT_PHASE1_DEC17.md`) and the options in `docs/ARCHITECTURE_DECISION_DEC17.md`. It covers the Next.js + React direction you asked for. One gate in it (Step 0 below) must pass before the storefront is moved.

---

## 0. Gate before anything is moved: Cloudflare compatibility spike

Cloudflare's current OpenNext guide recommends **vinext** for new Next.js apps on Workers and treats OpenNext as the route for existing projects (https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/). Neither the search I ran nor that page confirmed Hyperdrive or R2 support, so the spike must prove them. The spike is a throw-away branch, deployed to a preview Worker, with no production change:

1. Next.js App Router page reading a product through Hyperdrive (the existing `HYPERDRIVE` binding).
2. The same page reading an image from R2 (`UPLOADS`).
3. Express `/api/products` running inside the same Worker.
4. Inline script support under the existing CSP (see §10).
5. A request-scoped database pool (the Dec 16 incident was a shared promise cached across requests; Next's module-level caching must not repeat it).

**If the spike fails, the fallback is Option A** (keep the current stack and rebuild the UI in place, using the same shared components). The admin plan (§3) and the backend plan (§2) are identical in both cases.

---

## 1. How the existing HTML/CSS/JS storefront migrates to Next.js + React

Today every store page is a shell (`public/pages/*.html`, `public/index.html`) whose header, footer, menu and content are drawn by 37 JS modules in `public/assets/js/store/`. The Worker injects SEO tags into those shells (`backend/services/seo.js`, `backend/routes/site.routes.js`).

| Today | Next.js + React equivalent |
|---|---|
| `public/index.html` + `store/sections/home/*.js` (14 modules) | `app/page.tsx` (Server Component) + `components/home/*.tsx` |
| `pages/shop.html` + `store/pages/shop.js` | `app/shop/page.tsx` (reads search params) |
| `pages/category.html` + `store/pages/shop.js` | `app/category/[slug]/page.tsx` |
| `pages/product-details.html` + `store/pages/product.js` | `app/product/[slug]/page.tsx` (static at build for each product, refreshed by revalidation) |
| `pages/checkout.html`, `order.html`, `order-tracking.html`, `login.html`, `register.html`, `account.html` … | `app/checkout`, `app/order/[number]`, `app/track-order`, `app/login`, `app/register`, `app/account/*` |
| `pages/about.html`, `contact.html`, `shipping.html`, `returns.html`, `privacy-policy.html`, `terms-conditions.html`, `page.html` (CMS pages) | `app/about`, `app/contact`, … and `app/page/[slug]/page.tsx` for CMS pages |
| `pages/404.html` | `app/not-found.tsx` |
| `store/components/header.js`, `footer.js`, `category-menu.js`, `announcement-bar.js`, `menu-drawer.js`, `cart-drawer.js`, `image-viewer.js` | `components/layout/*.tsx`, `components/cart/*.tsx`, `components/media/*.tsx` (client components where interactive) |
| `store/product-card.js` | `components/product/ProductCard.tsx` |
| `store/cart.js`, `store/core.js`, `store/navigation.js` | `lib/cart.ts` (state in a React context + `localStorage`, same key so existing carts survive), `lib/api.ts` |
| `public/assets/css/store/*.css` (14 files, layered overrides) | One token file (`app/globals.css`: colours, type, spacing, shadows, radii, motion) + CSS Modules per component. Old files are kept until parity is proven, then removed. |
| `public/assets/js/addresses.js` (clean-URL rules shared by browser and server) | Kept as the single source of truth; a TypeScript port is generated from it and tested against it. |

**Build and output:** the Next.js app lives in `storefront/` (see §7). It is built by the adapter chosen in Step 0 and deployed to the same Worker. The existing `public/` folder keeps the admin and the non-page assets (fonts, images, videos, `_headers`).

**Rendering choice (SEO):** product, category and information pages are rendered on the server with their real title, description, canonical, Open Graph and JSON-LD (the same data `seo.js` builds today, ported to `generateMetadata`). No store page depends on JavaScript to show its content or its SEO tags.

---

## 2. Backend files that remain unchanged

These stay as they are (no edits planned beyond what is listed):

- `backend/app.js` (Express app), `backend/routes/*.routes.js`, `backend/controllers/**`, `backend/services/**` (orders, payments, PayFast, OTP, mailer, WhatsApp, notifications, customers, reviews, inventory, banners, settings, storage, catalog)
- `backend/middleware/*` (security, CSRF, auth, rate limits, upload, errors)
- `backend/db/*` (pool, Hyperdrive handling, migrate, session store)
- `backend/platform.js`, `backend/config/index.js`, `backend/utils/*`
- `backend/scripts/*`
- `database/migrations/*` (existing files are never edited; new ones are additive only)
- `server.js` (Node runtime), `wrangler.jsonc` bindings (HYPERDRIVE, UPLOADS, IMAGES, ASSETS, cron, vars), `public/_headers` (caching for assets)

**Planned backend edits (small, each listed):**

1. `worker/index.js`: add one routing step. `/api/*`, `/pay/*`, `/uploads/*`, `/media/*`, `/admin/*` and `/healthz` go to Express as today. Every other path goes to the Next.js handler. The Dec 16 per-request pool and `waitUntil` handling are kept as they are.
2. `backend/routes/site.routes.js`: its store-page handler is replaced by the Next.js handler. Its redirect rules (old addresses → clean addresses, `/order` as 302) move to the Next.js middleware, using the same `addresses.js` rules. The redirect tests in §9 must pass first.
3. `backend/services/seo.js`: kept while the old shells exist and used by the parity tests; retired once Next.js generates the same tags.
4. `backend/utils/memory-cache.js`: kept. Next.js caching for home-page data must not hold promises across requests (see §8).

No payment, order, customer, admin, inventory, review or upload logic changes.

---

## 3. Preserving the existing admin portal

- `public/admin/*.html` (15 pages) and `public/assets/js/admin/**`, `public/assets/css/admin/**` are **not rebuilt and not moved**. They stay in `public/admin/`, served by Workers Static Assets, exactly as now.
- `backend/routes/admin.routes.js` and all `backend/controllers/admin/**` stay unchanged.
- The admin keeps its own login (`/api/admin/login`), its own session cookie, and its own `X-Requested-With: zeekaboo-admin` header.
- Only one shared item changes: the Content-Security-Policy (§10). The admin must still load with it.
- Admin fixes, if you ask for any later, are made in place in those files. There is no second admin.
- **Check before any admin-facing change:** the 27-check API smoke test (already passing) plus a browser pass of each admin page at phone, tablet and desktop widths.

---

## 4. How the frontend talks to Express

- Same origin: the storefront and `/api/*` are served by the same Worker, so cookies, CSRF and CORS are unchanged.
- **Server Components** (product, category, home and information pages) read the data they need directly through the existing service functions in `backend/services/catalog.js`, `settings.js`, `banners.js` and `seo.js`. No extra HTTP hop, and the same SQL and caching as today.
- **Client components** (cart, checkout form, login and OTP, account, reviews form, search filters) call the existing `/api/...` routes with `fetch`, sending `X-Requested-With: zeekaboo` (required by `middleware/security.js`) and `credentials: 'same-origin'`.
- `lib/api.ts` is a single typed wrapper: it sets the header, parses the `{ error }` shape the backend already returns, and throws a consistent error. Its request and response types are written from the existing controllers, not from guesses, and each one is covered by a test.
- No API route is renamed or removed. Any new data a page needs is added as a new route only when no existing one can serve it.

---

## 5. Neon PostgreSQL stays connected as it is

- Production: Hyperdrive binding `HYPERDRIVE` (id already in `wrangler.jsonc`), used by `backend/db/index.js` per request. Unchanged.
- Local development: `DATABASE_URL` or `DB_*` variables, as now. Unchanged.
- No new database user, no new connection string, no credential in Git.
- No table, column or row is changed by the migration. Any future schema change is a new numbered migration file, applied through the existing `schema_migrations` runner, after a backup and a test on a Neon branch.

---

## 6. Cloudflare Workers, Hyperdrive and R2

| Resource | Role after migration | Change |
|---|---|---|
| Worker `zeekaboo-final` (`worker/index.js`) | One Worker for Express and Next.js | Routing step only (§2) |
| Workers Static Assets (`public/`) | Admin, fonts, images, videos, `_headers`; Next.js static output | `assets.run_worker_first` list updated to cover the new storefront paths |
| Hyperdrive | Neon connection for Express and Next.js server code | None |
| R2 `UPLOADS` | Product, category and banner photos | None (storage service unchanged) |
| Cloudflare Images `IMAGES` | WebP conversion of uploads | None |
| Cron `17 * * * *` | Stale-order cancel and session cleanup | None |
| Variables and secrets | As now (`SESSION_SECRET`, `ADMIN_PASSWORD`, `SMTP_PASS`, PayFast keys in the dashboard, never in Git) | None |

The build command in `wrangler.jsonc` changes from `node tools/pages.js` to the Next.js build (Step 0 adapter), followed by `tools/pages.js` for the remaining shells. The Cloudflare Workers Build settings in the dashboard need the same change.

---

## 7. Proposed GitHub folder structure

One repository, one `package.json`, so Workers Builds sees one build:

```
zeekaboo-final/
├── .github/                      (optional: workflow for the test suite, §9)
├── README.md                     (rewritten: local, GitHub, Cloudflare, maintenance)
├── package.json  package-lock.json
├── wrangler.jsonc                (only the build command and assets list change)
├── .gitignore  .env.example  .dev.vars.example
├── server.js                     (Node runtime, unchanged)
├── worker/
│   ├── index.js                  (routing step added: Express vs Next.js)
│   └── stubs/sharp.js
├── backend/                      (unchanged, see §2)
├── database/                     (unchanged; new migrations appended only)
├── storefront/                   NEW – Next.js App Router, React, TypeScript
│   ├── next.config.ts
│   ├── app/                      (routes listed in §1)
│   ├── components/
│   ├── lib/                      (api.ts, cart.ts, addresses.ts, seo.ts)
│   ├── styles/                   (globals.css tokens)
│   └── tests/
├── public/
│   ├── admin/                    (unchanged)
│   └── assets/                   (fonts, images, videos, admin css/js; store css/js kept until parity, then removed)
├── tools/                        (pages.js kept until the shells are retired)
├── tests/                        NEW – backend tests, admin API smoke, parity crawl, e2e
└── docs/                         (one README-linked guide per target; old update logs moved to docs/archive/)
```

Git practice: `main` deploys to production; every change goes through a branch and a Cloudflare preview deployment before merge. No `node_modules`, `.wrangler`, `.env`, `.dev.vars` or generated `dist/` in Git.

---

## 8. Deployment through Cloudflare

1. Push to a branch → Workers Builds runs `npm ci`, the test suite (§9), `npm run build` (Next.js build + `tools/pages.js`) and a preview deployment with its own URL.
2. The preview is checked: `/healthz`, the parity crawl, one checkout run on the PayFast sandbox, one admin login.
3. Merge to `main` → production deployment with **gradual rollout** (Workers versions): a small share of traffic first, then 100%. Rollback: Cloudflare → Workers & Pages → Deployments → Rollback.
4. Neon: no migration runs in the deploy unless it is listed in the PR, has been tested on a Neon branch, and has a backup.

**Caching rule:** Next.js may cache rendered pages and data between requests. Data that is per-visitor (cart, account, order, checkout) is never cached. Shared data (home, products) uses `revalidate` with explicit tags, and the admin's existing `clearBootCache()` and SEO cache clear are wired to the same tags, so an admin change shows on the storefront at once.

---

## 9. Features that could be affected, and how each is protected

| Feature | Risk | Protection |
|---|---|---|
| SEO: titles, descriptions, canonicals, JSON-LD, sitemap, robots | Tags lost or changed | Parity crawl: for every public URL, compare `<title>`, meta description, canonical, robots and JSON-LD between the current site and the preview. Any difference is reviewed. |
| Old addresses and redirects (`/p/…`, `/c/…`, `/page/…`, `/pages/*.html?…`, order links 302) | Broken links, lost search ranking | Redirect table tests for every entry in `addresses.js` |
| Cart and checkout | Lost cart, wrong totals, lost orders | Cart key kept (`localStorage`), e2e checkout test, server still recomputes totals; no change to order logic |
| PayFast payments | Wrong return or notify address, signature failure | Sandbox run for the full flow; return and notify URLs unchanged (`BASE_URL`); signature code untouched |
| Cash on delivery, bank transfer, payment proof upload | Lost screenshots | Upload path unchanged; e2e test uploads a proof |
| Customer login, OTP, registration, password reset | Session cookie or CSRF header missing | Same cookie name and path; e2e test with SMTP mock and sandbox SMTP |
| Order tracking and order pages (private code in URL) | Code leak in logs or caches | 302 redirect kept; `Cache-Control: no-cache`; no caching of these pages |
| Reviews, newsletter, contact form | Form broken, duplicate submit | Existing endpoints; e2e test per form |
| Search, filters, shop sorting | Query parameter mismatch | Parity crawl on query strings listed in `addresses.js` |
| Home page videos and sample reviews | Autoplay or sample labels missing | Tests from Part 8 move with the components |
| Admin login, admin edits to the storefront | Admin changes not showing | Cache-tag wiring (§8); admin smoke test; browser pass |
| Cron jobs and first-admin bootstrap | Duplicate runs | Unchanged code path (`worker/index.js` scheduled handler) |
| Dec 16 incident (shared promise in cache) | Returns with Next.js module caching | Request-scoped data loading; a regression test that cancels a request mid-load and checks the next request still works |
| Images and R2 | Broken photos | Same `/uploads/*` and `/media/*` routes; image check in parity crawl |
| Accessibility and keyboard use (category menu, carousels) | Regressions in the rebuilt components | Keyboard tests; reduced-motion check (both existed in Part 8) |

---

## 10. Content Security Policy (must be decided before Step 0 passes)

The current policy is strict: `script-src 'self'` and `script-src-attr 'none'` (see `public/_headers` and the helmet config). Next.js injects inline scripts for hydration and JSON-LD by default. Two options:

- **Nonces** (recommended): a middleware creates a per-request nonce and sets it in the CSP and on Next.js scripts. Strict, and it keeps `script-src 'self'` for everything else.
- **Hashes**: works only for static pages; not suitable for every route.

The admin keeps its current policy unchanged.

---

## 11. Steps, with a stop point at each

| Step | Work | Output | Stop point (you review) |
|---|---|---|---|
| 0 | Cloudflare spike on a branch (§0) | Pass/fail report with preview URL | Choose the adapter, or fall back to Option A |
| 1 | Test suite first: backend unit tests, admin API smoke, parity crawl of the **current** site (baseline), e2e checkout/login/forms on the current site | Baseline results saved in `tests/baseline/` | Baseline accepted |
| 2 | Storefront shell in `storefront/`: tokens, layout, header, footer, menu, cart, product card (no pages moved yet) | Components with unit tests | Visual review of components at 5 widths |
| 3 | Pages moved one group at a time: home → shop/category → product → information/CMS → account/auth → cart/checkout/order | One PR per group, each with a parity report | Each group reviewed and deployed to preview |
| 4 | Worker routing switch and redirect table; old shells kept behind the routing for one release | Routing change PR | Production gradual rollout approved |
| 5 | Remove retired store CSS/JS and the old SEO shell code after two clean releases | Cleanup PR | Approved |
| 6 | README, operations guide, maintenance guide (how to edit sections, add a page, change a component, manage products, change the schema safely) | Docs | Approved |

Database: no step applies a migration to Neon. Any migration is a separate proposal with a backup plan.

---

## 12. Preventing data loss and regressions

- **Data:** no destructive SQL in any step. Any future migration is additive, reversible where possible, tested on a Neon branch first, and runs only after you approve it. Before any production deploy that touches the database, a Neon backup or branch snapshot is taken and its ID is recorded in the PR.
- **Orders and payments:** the order, stock and payment code is not edited. Its tests run on every PR.
- **Regressions:** test suite (§9) runs on every PR; parity crawl compares the live baseline; preview deployments before production; gradual rollout; one-click rollback in Cloudflare.
- **Secrets:** none in Git, none in logs, none in test output. Test runs use sandbox or mock keys only.
- **Honest reporting:** each result is recorded as tested successfully, implemented but not tested, requires external credentials, requires manual Cloudflare configuration, or requires production verification.

---

## What I need from you

1. Approve the plan, or change it. In particular:
   - Step 0 spike first (recommended), with Option A as the fallback if the spike fails.
   - The CSP approach in §10 (nonces).
2. Confirm that you can provide, for the later steps: PayFast sandbox keys, SMTP sandbox details, and a Neon branch or backup for the test database.
3. Confirm that the repository can accept a `storefront/` folder and a `tests/` folder (both are new; nothing existing is removed in Step 0).

Nothing in this plan has been implemented yet.
