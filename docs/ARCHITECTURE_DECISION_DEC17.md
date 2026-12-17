# Zeekaboo – Phase 2 architecture decision (17 Dec 2026)

Status: **proposal, waiting for approval.** No framework has been installed and no storefront code has been changed.

## What must stay the same (non-negotiable in every option)

- Express backend, admin API and admin SPA (see `docs/AUDIT_PHASE1_DEC17.md` §3 and §7).
- Neon PostgreSQL through Hyperdrive, and the R2 `UPLOADS` bucket.
- PayFast, COD and bank transfer flows, order numbers, emails and the cron job.
- Existing URLs and SEO: clean store addresses (`/shop`, `/product/…`, `/c/…`), the sitemap, robots, and the old-address redirects.
- Deployment through Cloudflare Workers Builds from GitHub, with the same secrets.

## Constraints from the audit

1. The storefront is static HTML plus JavaScript, and SEO depends on the Worker injecting tags (`backend/services/seo.js`). Any new framework has to keep product and category pages indexable without JavaScript.
2. The Worker runs the Express app through `nodejs_compat`. A separate frontend runtime has to work with Hyperdrive and the per-request pool, and that has not been tested for any framework.
3. There are no automated tests yet. A large rewrite without tests would be unverifiable.

## Current Cloudflare guidance on Next.js (checked 17 Dec 2026)

A web search of Cloudflare's documentation found the following. This was one search, not a full read of the docs:

- Cloudflare's OpenNext guide says it now **recommends vinext for new Next.js apps on Workers**, and presents OpenNext as the route for **maintaining existing** OpenNext projects. Source: https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/
- The same guide lists gaps: Node.js middleware from Next.js 15.2 is not supported, and Partial Prerendering and Composable Caching are experimental.
- The search did **not** confirm Hyperdrive or R2 support for either adapter. That must be tested before any decision depends on it.

## Options

### A. Keep the current stack and rebuild the storefront UI in place (recommended now)

- Replace the layered CSS with one token-based design system (colours, type scale, spacing, shadows, radii, motion).
- Turn the repeated header, footer, product card, buttons, modals, search and filters into shared ES modules that every page imports. Stop building them separately on each page.
- Keep every URL, SEO tag and API call. Add the tests from Phase 6 first.
- **Pros:** no new build system, no change to Cloudflare deployment, SEO unchanged, smallest risk for the live shop.
- **Cons:** no framework routing or component state. The UI is less "modern framework" than option B or C, but it can look just as premium.

### B. Vite + React single-page storefront, built into `public/`

- React components and client routing, built into the existing static `public/` folder. The Express API stays as it is.
- **Pros:** modern component model; Cloudflare-native (static assets).
- **Cons:** product and category pages need pre-rendering or server-injected tags to keep SEO. That is extra work, and the same risk as now.

### C. Next.js through vinext (Cloudflare's current recommendation for new apps)

- Full Next.js (App Router, static generation for product pages) on Workers, with the Express API kept or moved.
- **Pros:** the most complete modern storefront; static generation helps SEO.
- **Cons:** the largest change. It adds a second build and a new deployment path. Hyperdrive, R2 and the Express routes have not been tested with it, and the Node-middleware gap may matter. This needs a spike (a small test deployment) before it is chosen.

## Recommendation

Option **A** now, so that the redesign ships safely. Then run a **time-boxed spike** of option C on a separate branch. The spike tests Hyperdrive, R2, the Express API and one product page against a Cloudflare preview. If it passes, the storefront can move to C in a later phase without losing the Phase 4–6 work. If it fails, A stays.

This follows the rule in your brief: when a different architecture is more suitable, it is explained before it is built.

## Migration risks (summary)

- SEO regression: product, category and page tags, and the sitemap. Mitigation: automated checks of the page `<head>` for every route before and after.
- Checkout regression: mitigation: the checkout and PayFast tests exist before any checkout file changes.
- Deployment: a new build command changes Workers Builds. Mitigation: a preview deployment first, and the rollback steps from the existing docs.
- Cost of time: option C adds a spike and a second build, so it would take longer than option A.

## What I need from you

Please choose the storefront direction (see the question below). Phases 3 to 7 follow the choice.
