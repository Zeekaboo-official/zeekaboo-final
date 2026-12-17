# Zeekaboo version 5 – storefront modernization report (17 December 2026)

This report covers the work done under the approved plan `docs/MIGRATION_PLAN_DEC17.md` (Phases 0–7): what changed,
what was tested and how, and what still has to be checked with your real accounts.

## 1. Summary

- Every customer page was rebuilt in **Next.js 16 + React 19 + TypeScript** with a new design (rounded cards, soft
  glass header and drawers, gentle animations that respect "reduce motion", phone-first layouts).
- It runs on the **same Cloudflare Worker**, deployed from GitHub the same way. No other host was added.
- The **backend, database schema, payments, admin panel, Hyperdrive, R2, Images and secrets are unchanged**. No
  database migration is needed and no data is touched.
- Old addresses keep working (301 redirects); search-engine titles, descriptions, canonical addresses, robots rules,
  Open Graph and structured data match the previous site (automated check, section 4).
- Security was kept or tightened: per-request CSP nonce for the storefront (only the page's own scripts can run),
  the admin keeps its strict policy without inline scripts.

## 2. Phase 0 – Cloudflare compatibility spike

Done on a separate branch (`spike/cloudflare-nextjs`) before any change. Result: **passed**. A Next.js app built with
the official Cloudflare adapter (`@opennextjs/cloudflare`) ran inside the same Worker as the Express backend in
Cloudflare's runtime (workerd), with the nonce CSP, Hyperdrive in local mode, and within Cloudflare's size limits.
So the plan's main path (Next.js) was used, not the fallback (Option A).

## 3. What changed

### Architecture

```
worker/index.js  (one Cloudflare Worker)
  ├─ /api /pay /uploads /media /admin /healthz /sitemap.xml /robots.txt → Express backend (unchanged logic)
  ├─ old addresses (/p/…, /c/…, /pages/….html, /track, /search, /index.html…) → 301 to the new address
  └─ everything else → Next.js storefront (OpenNext), which reads data from Express inside the same request
```

**Deviation from the plan:** the storefront is in `src/` at the top level, not in a `storefront/` folder. This lets
Next.js use the existing `public/` folder (admin panel, images, fonts) directly and keeps one `package.json` and one
build. No other folder was reorganised.

### Customer pages (all redesigned)

Home · All toys / search (`/shop`) · categories (`/category/<name>`) · product (`/product/<name>`, photo gallery with
zoom viewer) · cart drawer · checkout · order page (confirmation, payment status, bank-transfer proof upload, progress)
· track order · about · contact (form) · shipping & delivery · returns & refunds · privacy · terms · admin-made
information pages (`/page/<name>`) · log in (password or email code) · register (email code) · forgot / reset
password · my account (orders, addresses, profile, password) · not found / error pages.

Shared parts in `src/components/` (header, menus, cart drawer, footer, product card, price, gallery, filters, forms,
icons…); design values in `src/styles/tokens.css`; editable home and footer content in `src/lib/site.ts`.

### Backend (small changes only)

- `backend/routes/site.routes.js`: the old storefront HTML handler was removed (Next.js draws those pages now). Admin,
  uploads, media, robots, sitemap and 404 are unchanged.
- `GET /api/seo?path=…` was added: it returns the same tags the old pages got from `backend/services/seo.js`.
- `backend/controllers/payments.controller.js`: the PayFast hand-over page uses the new `public/assets/pay.css`.
- `backend/scripts/check.js`: checks the new required files and understands the new page addresses.

### Admin panel

Kept as it was (no rebuild, no second dashboard). Only: its page files are still written by `tools/pages.js` (now
admin-only), and four help texts point to the reports' new place in `docs/archive/`.

### Files removed (still in the git history of `main`)

`public/index.html`, `public/pages/*.html` except `404.html`, `public/assets/js/store/`, `public/assets/css/store/`,
`public/assets/js/site.js`, `site-config.js`, `brand.js`. Earlier update reports and the Hostinger guide moved to
`docs/archive/`.

### Configuration

- `wrangler.jsonc`: build command `node tools/pages.js && npx opennextjs-cloudflare build`; static files from
  `.open-next/assets`; the Worker runs first for `/`, `/index.html`, `/api/*`, `/pay/*`, `/pages/*`. Bindings, vars, Hyperdrive ID,
  R2 bucket, cron and `"name"` are **unchanged**.
- `public/_headers`: long caching for `/_next/static/*` (file names change on every build).
- `package.json`: version 5.0.0; new scripts `dev:web`, `build:web`, `typecheck`, `test:e2e`; Node.js ≥ 20.9.
- New: `next.config.ts`, `open-next.config.ts`, `tsconfig.json`, `.env.example`, `.dev.vars.example`.

## 4. Test results

All run in this environment against the new site under Cloudflare's runtime on this computer (`wrangler dev`), a
local PostgreSQL database with the schema and seed data, and local stand-ins for email and PayFast.

| Check | Result |
|---|---|
| `npm test` – backend: store, cart, coupons, COD / bank orders, stock, tracking, forms, CSRF, accounts with email codes, admin, PayFast signatures, rate limits | **38 / 38 passed** |
| `npm run test:seo` – status codes, redirects, titles, descriptions, canonical, robots, Open Graph, structured data and a server-drawn `<h1>` on 37 addresses, compared with the recording of the site before the redesign | **37 / 37 passed** (one recorded, intended difference: `/track-order` now has its own title instead of the generic one) |
| `npm run test:e2e` – real Chromium at 390 / 820 / 1366 px: every page, shop filters, COD checkout, bank transfer with proof, PayFast hand-over, product page, sign-up with email code, contact form, admin log-in and screens; fails on any console error, CSP block or failed file | **9 / 9 passed** |
| `npm run typecheck` | passed |
| `npm run check` | passed |
| `wrangler deploy --dry-run` (full production build) | passed; upload 7011 KiB, 1472 KiB compressed (limit on Workers Paid: 10 MiB compressed) |
| Fast-editing mode (`dev:node` + `dev:web`) | home, shop, product, `/api/boot`, `/admin/` and a cart quote answered 200 |

Problems found and fixed during testing include: a hydration mismatch on checkout in production builds, the filter
check boxes not reacting until the page reloaded, the home canonical address losing its trailing slash, an empty
notification bubble, the newsletter field collapsing on phones, and a redirect loop on `/admin/` in Next.js
development mode.

## 5. Still to check with your real accounts

These could not be tested here because they need your credentials or the live Cloudflare account. Nothing was faked:
the tests above used local stand-ins, which prove the shop sends and checks the right data, not that your accounts work.

| What | How to check (after deploying) |
|---|---|
| Workers Builds builds version 5 from GitHub | the build log shows `OpenNext build complete` and **Success** (needs `NODE_VERSION=22`, section 6) |
| Neon through Hyperdrive | `/healthz` → `{"ok":true,"database":"ok"}`; home page shows your products |
| R2 + Cloudflare Images | Admin → upload a product photo; it shows on the product page |
| SMTP email | register a test customer (the code arrives), place a COD order (order email arrives) |
| PayFast sandbox, then live | one sandbox payment → order shows *Payment received*; one cancelled → *not completed*; then one small live payment |
| Speed on the live network | open the home and a product page on a phone on mobile data; first visit after a deploy is a little slower |
| Search engines | Google Search Console → URL inspection of the home page and a product (optional) |

## 6. Deploying – exact steps

Full guide: `docs/LIVE_DEPLOYMENT.md`, **Part 6 – Updating the live Worker to version 5**. In short:

1. Neon → Branches → create `before-v5` (safety copy; the update does not change the database).
2. **Worker name:** `wrangler.jsonc` says `"name": "zeekaboo-final"`, while the guides call the live Worker
   `zeekaboo`. This was already so before version 5 and was not changed, because it decides which Worker is replaced.
   Check the name of the Worker connected to `Zeekaboo-official/zeekaboo` in Workers & Pages, and make `"name"` match
   it before uploading.
3. Worker → Settings → Build: build command empty, deploy command `npx wrangler deploy`, root `/`, and build variable
   `NODE_VERSION` = `22`.
4. Put the new files on GitHub (GitHub Desktop recommended; remove the files listed in section 3 "Files removed").
   Test on a preview branch first if branch builds are on.
5. Check with the list in section 5 and `docs/LIVE_DEPLOYMENT.md` Step 11.
6. Rollback if needed: Deployments → previous version → Rollback.

No secrets, variables, database, Hyperdrive, R2 or domain settings need changing.

## 7. Notes

- **Node.js-only hosting:** the customer pages now run on the Cloudflare Worker. `server.js` still runs the backend
  and admin on Node.js for local development, but a Node.js host such as Hostinger can no longer serve the full shop.
- **Carts survive the update:** the cart is stored under the same browser key as before.
- **Development history:** branch `dev/nextjs-modernization` (commits per phase), on top of the untouched `main`.
