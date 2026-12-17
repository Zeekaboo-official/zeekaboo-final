# Zeekaboo version 6 – revamp report (17 December 2026)

Work done on the project ZIP you supplied (identical to the version 5 delivery), on branch `dev/revamp-v6`. Nothing was
deployed and nothing on the live site, in Neon, R2 or Cloudflare was changed.

## 1. Summary

- **Catalogue:** 216 new toys in 12 categories (8 existing + Building & Construction, Action Figures & Playsets,
  Musical Toys, Gifts & Activity Sets), each with SKU, category, type, price, stock, ages, description, key features,
  specifications, search words and search-engine title/description. With the original 16 that makes **232 toys**.
  The import is safe to repeat and never changes existing products.
- **New shop features:** brands (admin + shop + brand pages), product types (subcategories) in menus and filters,
  brand and type filters with counts, header search suggestions, wish list (browser, and the customer's account when
  logged in), product page tabs (description, specifications, reviews, shipping & returns), review form on every
  product, real star ratings, "frequently bought together" (from real orders only), recently viewed, a category menu
  on computers, and new home sections (shop by category, top picks, educational & STEM, trending, shop by brand,
  recently viewed).
- **Product photos: none were added.** No openly licensed source of photos that show these toys could be reached
  (section 6). Every toy shows a drawing of its kind of toy (15 new drawings), labelled "Illustration · photo coming soon"
  on its page, and photos can be added by SKU in the admin panel or with `npm run catalog:photos`.
- **Admin:** a Brands screen; product form gains brand, type, key features, specifications, search words, search
  engine texts and photo descriptions; a safeguard before deleting a toy that is in orders. Nothing was rebuilt.
- **Database:** one additive migration (`009_catalog_v6.sql`). The new code works before and after it is run.
- **Tests:** 46/46 backend, 37/37 search-engine parity, 13/13 browser tests pass (section 7).

## 2. Live site inspection (zeekaboo.com, 17 December 2026)

Inspected with a real browser at 1366, 820 and 390 px, and through its public API:

| Finding | |
|---|---|
| Version | The version 5 Next.js storefront is live (`/_next/static/` scripts). |
| Products | 16 products in 8 categories; **none has a photo** (every card shows a drawing). |
| Payments | Cash on Delivery is the only usable option; online payment (PayFast) is switched on but has no keys, so it is hidden. |
| Layout | No sideways scrolling on the home, shop and category pages at any of the three widths. |
| Errors | No page errors. The only browser messages were Cloudflare's own analytics beacon being blocked by the inspection environment, not the site. |
| Brands, wish list, search suggestions, product specifications | Not present (version 5). |

The admin panel of the live site was not opened (it needs your login).

## 3. Issue checklist and what was done

| Issue found | Status |
|---|---|
| Only 16 products; categories with 1–3 toys look empty | Starter catalogue: 216 toys, 17–21 per category |
| No product photos | Not solvable without your photos (section 6); type-specific drawings labelled as such; photo import tools |
| Same drawing for every toy in a category (e.g. all baby toys as a rattle) | 15 new drawings; each toy gets one matching its type |
| Product page thin: no SKU, brand, features, specifications, reviews | Tabs, specifications table, key features, reviews and form, SKU, brand, type, ratings |
| No brands, no brand filter | Brands in database, admin, filters, brand pages, sitemap, structured data |
| Search had no suggestions | Accessible suggestions box (keyboard, screen readers) |
| No wish list | Wish list: browser for visitors, account for customers, header count, page |
| Category bar had no way to reach types or ages on a computer | Category menu on hover (types, ages, shop all); types in the phone menu |
| "New arrivals" could show 8 toys of one category | Rows now mix categories |
| SEO parity test never checked robots.txt (returned early) | Fixed; checks every old rule is kept |
| Category page descriptions include a live count, which broke the parity test | Test compares wording, not the number |
| Deleting a toy that is in orders gave no warning beyond the usual "Delete?" | Second confirmation, with the number of orders |
| Admin API errors did not carry the HTTP status | Fixed (needed for the delete safeguard) |
| Mega menu and search box were too see-through over the hero | Made nearly solid |

## 4. Implemented features by area

**Storefront** (`src/`): header search suggestions (`SearchBox.tsx`); wish-list heart on cards and product pages
(`WishButton.tsx`, `lib/lists.tsx`); `/wishlist`; `/brand/<name>`; brand and type filters with counts and
"keep chosen choices visible"; product page rebuilt (`app/product/[slug]/page.tsx`, `ProductTabs`, `ReviewForm`,
`BoughtTogether`, `RecentlyViewed`); category menu (`CategoryNav.tsx`); home sections (`Sections.tsx`,
`site.ts → homeSections`); card brand, rating and second-photo-on-hover; 15 drawings (`lib/art.ts`).

**Backend** (`backend/`): `services/catalog.js` (new fields, filters, facets, suggestions, related, bought together,
brands, subcategories; detects whether migration 009 is applied), `services/wishlist.js`, product reviews in
`services/reviews.js`, brand pages and ratings in `services/seo.js`, sitemap brands, admin brands controller, product
form and CSV import of the new fields, photo descriptions, delete safeguard, rate limits for suggestions and wish lists.

**Data** (`database/`): `migrations/009_catalog_v6.sql`, `setup.sql` updated, `catalog/` (data, generated CSV/SQL,
photos-needed list, README), `backend/scripts/import-catalog.js`, `tools/catalog.js`, `tools/catalog-photos.js`.

**Not done** (see section 9): product variants (colour/size options), real product photos.

## 5. The starter catalogue

- Generic, unbranded toy types only. No trademarked names (no "Lego", "Barbie", "Monopoly", "Scrabble", "Uno"…).
- **No invented discounts or "Best seller" badges** (these need real prices and real sales). Badges used: "New" and
  "Gift idea". Some toys are marked as the shop's top picks (a choice, not a claim).
- Prices are starting values for a Karachi toy shop; stock numbers are placeholders (4–30). **Both must be replaced**
  with your real values; toys you don't sell should be hidden or removed before import. Checklist:
  `database/catalog/README.md`.
- Brands are empty: the real brand of a generic toy is only known to you or your supplier.
- Import: `catalog.sql` (Neon SQL Editor) or `npm run catalog:import` (`--hidden`, `--dry-run`). Tested: running it
  twice on a fresh database gives 232 products, 12 categories and no duplicates.

## 6. Product photos

The brief asks for real, licensed photos that show the actual product, and for nothing that misrepresents a toy.
What was tried:

| Source | Result |
|---|---|
| Wikimedia Commons (free licences) | API refused every request from the build environment (HTTP 429, too many requests from the shared address). |
| Openverse (Creative Commons search) | Anonymous daily quota already used up from the shared address. |
| Unsplash dataset | Its licence allows only internal machine-learning use, not publishing: not used, deleted. |
| Open Images (CC BY 2.0 Flickr photos) | Reachable, but the toy photos are mostly branded (LEGO, Star Wars, Barbie, Snoopy, video-game characters), worn second-hand toys or private snapshots, and none shows the specific toys in the catalogue. Not used. |

Using any of these as the photo of a product you sell would show customers a different toy than the one they
receive. So the shop shows a drawing of each kind of toy, clearly labelled, until you add photos:

- **Admin → Products → Import → photos named by SKU** (no terminal; stored in R2; works for every product), or
- `npm run catalog:photos -- <folder>` (WebP 480 px and 1200 px in `public/assets/catalog/`, alt text, optional credit
  line for photos you did not take), then `npm run catalog:build`.
- `database/catalog/photos-needed.csv` lists all 216 toys with the file names to use.

Photos from your suppliers are usually allowed for selling their products, but check with them.

## 7. Testing report

All run in the build environment against the site under Cloudflare's local runtime (`wrangler dev`), a local
PostgreSQL database (with the starter catalogue imported) and local stand-ins for email and PayFast.

| Check | Result |
|---|---|
| `npm test` (backend: store, accounts, admin, payments, limits, **catalogue v6**) | **46 / 46 passed** (8 new) |
| `npm run test:seo` (37 addresses compared with the site before the redesign) | **37 / 37 passed** |
| `npm run test:e2e` (real Chromium at 390 / 820 / 1366 px; fails on any console or CSP error) | **13 / 13 passed** (4 new: search suggestions, wish list, product page, category menu; admin test extended) |
| Page tour: every page incl. `/wishlist`, a type page and a catalogue product, at three widths | no sideways scrolling, heading present |
| `npm run typecheck`, `npm run check` | passed |
| Production build (`wrangler deploy --dry-run`) | passed; 7140 KiB, 1497 KiB compressed |
| Fresh install: `setup.sql` + `seed.sql` + `catalog.sql` twice | 232 products, 12 categories, 9 migrations recorded, no duplicates |
| Old database (migrations 001–008 only) with the new code | products, search, filters, product page, reviews and start-up data all work; brands, types and account wish lists stay hidden |
| Photo import tool (synthetic test image, removed afterwards) | WebP sizes written, too-small and unknown-SKU files skipped, credit kept |

**Failed:** none at the end. Found and fixed during testing: see section 3.

**Not tested here:**
- The live Neon database with migration 009 (needs your Neon access).
- R2 photo uploads on Cloudflare (tested only on the local R2 copy) and Cloudflare Images resizing.
- Real email delivery (SMTP) and PayFast sandbox/live (need your accounts).
- Workers Builds from GitHub.
- Speed on the live network.

## 8. Deploying version 6

`docs/LIVE_DEPLOYMENT.md` → **Part 7**. In short:
1. Neon → create branch `before-v6`.
2. Neon SQL Editor → run `database/migrations/009_catalog_v6.sql`.
3. Push the code (GitHub Desktop) → Workers Builds deploys it.
4. Check the pages.
5. Optional: import the starter catalogue (hidden first is recommended).
6. Add photos.

Rollback: Deployments → Rollback (version 5 works with the updated database).

The Worker name note from version 5 still applies: `wrangler.jsonc` says `zeekaboo-final`; it must match the Worker
connected to your repository.

## 9. Remaining limitations

- **No product photos** (section 6). This is the biggest visual gap and needs your photos.
- **Product variants** (one product with colour/size options and separate stock) are not built: they need changes to
  the cart, checkout, orders and stock. Sell each variant as its own product for now.
- Starter catalogue prices, stock and facts are not your real data until you check them.
- "Trending now" and "Best sellers" stay hidden until there are real orders; "Frequently bought together" appears per
  toy once real orders contain it with other toys.
- Reviews and ratings appear only after you publish real reviews.
- The wish list of a visitor without an account is kept in that browser only.
- Live performance (Core Web Vitals) was not measured; the drawings are inline SVG and photos are lazy-loaded WebP.
