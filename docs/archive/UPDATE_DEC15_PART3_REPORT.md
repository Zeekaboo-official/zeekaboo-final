# Zeekaboo – Website update, part 3 (15 December 2026)

Premium look, photo viewer, WhatsApp ordering removed, two-method checkout, logo loading screen, numbers from real
data, customer reviews, category menu fix, SEO and email OTP. Built on parts 1 and 2. Same project and folders,
no new packages.

---

## 1. What was done

| Request | Result |
|---|---|
| **Premium, calmer design** | New stylesheet `premium.css`, loaded last on every store page. Sections are white or one light grey; no background patterns, wave edges, floating shapes, blobs or header rainbow stripe; one accent colour (Zeekaboo pink) for main buttons and prices, brand purple for text and second buttons; thin borders and soft shadows; category pills without cartoon icons; header icons as simple outlines; "Why shop with us", age and category tiles as clean white cards; footer on light grey. Logo, fonts and brand colours unchanged. To go back to the old look, remove `premium` from `storeCss` in `tools/pages.config.json` and run `npm run pages`. |
| **Real product photos** | **Not added – I have no photos of your products and cannot download pictures here.** Wherever a product has photos (Admin → Products → Photos) they are now used: cards (same square frame, whole product visible), product gallery, viewer, related toys, search, cart, checkout, home hero (a top-pick photo is used when a slide has no photo of its own), `og:image` and Google product data. Products without photos still show their drawing, on a neutral background, until you upload photos. |
| **Photo viewer** | Product page: big photo + thumbnails (click to switch). Click the photo → full-screen viewer: previous / next buttons, ← → keys, swipe on phones, thumbnails, click to zoom 2× (move the mouse to look around), Esc / × to close, keyboard focus kept inside. Photos keep their own shape. One photo → no thumbnails or arrows. |
| **WhatsApp ordering removed** | Removed: "Order on WhatsApp" on product pages, "Order on WhatsApp" in the cart, "Order on WhatsApp" in "Why shop with us" (now "Secure checkout") and in the menu. Ordering is only: product → quantity → Add to cart / Buy now → checkout → payment. Kept for **questions only**: floating WhatsApp button ("Questions? Chat with us"), Contact page, footer icon, menu "Questions? WhatsApp us". **Your announcement bar text "Order on WhatsApp" is saved in your database** – change it in **Admin → Settings → "Top bar messages"** (the setup data now says "Easy online ordering"). |
| **Checkout payment** | Two methods: **Online payment** (selected when the page opens) with **PayFast** shown underneath, and **Cash on Delivery**. Choosing COD hides the PayFast part completely; choosing Online payment shows it again. The total never changes when switching. Bank transfer appears as a third method only if you switch it on and enter account details. Without PayFast keys, Online payment is greyed out ("Not available yet") and COD is selected. The real PayFast flow (signed response checked on the server, amount check, paid only once, failed / cancelled handling, transaction ID saved) is unchanged. Order summary shows product pictures. |
| **Logo loading screen** | The Zeekaboo logo (`assets/images/logo.svg`) on white with a thin bar, shown only if a page takes longer than about ⅓ second to start (fast pages never flash it), removed as soon as the page is drawn; also while an order is being placed ("Placing your order…" / "Taking you to PayFast…"). The PayFast hand-over page shows the logo too. |
| **Numbers section** | Four facts: number of products and number of categories (**counted live** from your database – e.g. 523 products shows "500+", 16 shows "16"), "Delivery across Pakistan" and "Secure checkout". So "500+ Products" appears automatically once you really have 500+ products. Admin → Settings → Numbers section: hide it, or use your own confirmed figures instead of the counted ones. |
| **Social icons** | Facebook, Instagram, TikTok, YouTube, WhatsApp were added in part 1. An icon shows only when its link is filled in Admin → Settings (TikTok and YouTube are empty in your settings, so they are hidden until you add your real links). |
| **Customer reviews** | "What our customers say" on the home page, filled from **Admin → Customers → Reviews** (name, city, review, optional stars, "where it came from", show/hide, order). **Hidden while there are no reviews – none were invented.** More than 3: a row with arrows / swipe. No star ratings are given to Google. |
| **Category menu bug** | Cause: every category opens a new page, and the new page drew the menu scrolled back to the start. Fix: the menu's position is saved while scrolling and clicking and put back on the next page; the opened category is highlighted; auto-scroll pauses for a moment after arriving. |
| **SEO** | Store pages now go through the server, which adds per page: own title, own meta description, canonical link, Open Graph / Twitter tags, structured data (home: Organization + WebSite search; product: Product + Offer with real PKR price and stock + BreadcrumbList; category: CollectionPage + BreadcrumbList; info pages: BreadcrumbList); `noindex` for search results, filtered/sorted lists and missing products (404). Sitemap has last-modified dates; robots.txt blocks private pages. One `h1` per page, alt text on every image. If the database cannot be read, pages are still sent, just without the extra tags. |
| **OTP (email codes)** | Sign-up: the account is created only after the 6-digit code from the email is entered. Log in: "Log in with an email code instead" (password log-in still works). Codes: secure random, stored only as a keyed hash, valid 10 minutes, single use, newest code replaces older ones, 5 wrong tries lock the code, one code per 60 s and 5 per hour per email, plus per-connection limits; never logged. Uses your existing email settings (SMTP). **Without SMTP, sign-up and log-in work exactly as before** (no codes), so nothing breaks. SMS is not included: the project has no SMS provider. |

## 2. Files

### A. Modified
| File | Change |
|---|---|
| `backend/services/orders.js` | Payment options: Online payment (PayFast), COD, Bank (only when set up); old choices still accepted |
| `backend/controllers/store.controller.js` | Start-up data: live counts, reviews, OTP on/off, numbers settings |
| `backend/controllers/customer.controller.js`, `backend/routes/customer.routes.js`, `backend/services/customers.js` | Email-code sign-up and log-in; sign-up split into check + create |
| `backend/middleware/rate-limit.js` | Limits for sending / checking codes |
| `backend/routes/site.routes.js` | Store pages sent with SEO tags; sitemap with dates; robots.txt |
| `backend/controllers/admin/customers.controller.js`, `backend/routes/admin.routes.js` | Reviews (list / add / edit / delete) |
| `backend/controllers/admin/settings.controller.js`, `backend/services/settings.js` | "Hide numbers section" |
| `backend/services/catalog.js` | `countActive()` |
| `backend/controllers/payments.controller.js` | Logo on the PayFast hand-over page |
| `wrangler.jsonc` | `run_worker_first` also covers `/`, `/index.html`, `/pages/*` (needed for the SEO tags) |
| `public/assets/js/store/pages/checkout.js` | Two payment methods, PayFast under Online payment, loading screen while placing |
| `public/assets/js/store/pages/product.js` | WhatsApp ordering removed, photo viewer |
| `public/assets/js/store/pages/account.js` | Email code steps |
| `public/assets/js/store/cart.js` | "Continue shopping" instead of WhatsApp ordering |
| `public/assets/js/store/components/category-menu.js` | Keeps its scroll position |
| `public/assets/js/store/components/footer.js`, `menu-drawer.js`, `site-config.js`, `content-page.js` | WhatsApp only for questions |
| `public/assets/js/store/sections/home/hero.js`, `trust.js`, `shop-by-category.js`, `visit-store.js`, `stats.js` | Calmer sections, photos, live numbers |
| `public/assets/js/store/core.js`, `navigation.js`, `site.js` | Payment labels; hide loading screen when ready |
| `public/assets/js/admin/views/customers.js`, `settings.js` | Reviews tab; numbers options |
| `database/schema.sql`, `database/setup.sql` | Include migrations 005 and 006 |
| `database/seed.sql`, `database/seed/settings.json` | Announcement "Order on WhatsApp" → "Easy online ordering" (new installs only) |
| `docs/PAYMENT_GATEWAYS.md` | Two-method checkout |
| `tools/pages.config.json`, `public/index.html`, all files in `public/pages/` | Load `premium.css`, `loader.js`, `image-viewer.js` (product page), `reviews.js` (home) – regenerated by `npm run pages` |

### B. New
| File | Purpose |
|---|---|
| `public/assets/css/store/premium.css` | The premium look (loaded last) |
| `public/assets/js/store/loader.js` | Logo loading screen |
| `public/assets/js/store/components/image-viewer.js` | Full-screen photo viewer |
| `public/assets/js/store/sections/home/reviews.js` | Customer reviews section |
| `backend/services/seo.js` | Titles, descriptions, canonical, structured data |
| `backend/services/otp.js` | Email codes |
| `backend/services/reviews.js` | Reviews data |
| `database/migrations/005_reviews.sql` | `reviews` table – run once in Neon |
| `database/migrations/006_otp_codes.sql` | `otp_codes` table – run once in Neon |
| `docs/UPDATE_DEC15_PART3_REPORT.md` | This report |

### C. Removed
None.

## 3. Updating GitHub and the database
1. **Neon → SQL Editor** – run, in this order, every file you have not run yet:
   `003_newsletter.sql`, `004_contact_messages.sql`, `005_reviews.sql`, `006_otp_codes.sql`, then:
   ```sql
   INSERT INTO schema_migrations(name) VALUES ('003_newsletter.sql'),('004_contact_messages.sql'),('005_reviews.sql'),('006_otp_codes.sql') ON CONFLICT DO NOTHING;
   ```
   Each only creates a new table; nothing existing is changed or deleted. **Run 006 before (or right after) uploading**:
   if email (SMTP) is set up, sign-up uses codes, and without the table it answers "Email codes are not available right now".
2. Upload the ZIP's `backend`, `database`, `docs`, `public`, `tools` folders and `wrangler.jsonc` to
   `Zeekaboo-official/zeekaboo-final` (Add file → Upload files; `public` on its own because of GitHub's 100-file limit), or:
   ```bash
   git clone https://github.com/Zeekaboo-official/zeekaboo-final.git && cd zeekaboo-final
   # copy the ZIP's zeekaboo-final folder contents over this folder
   git add -A && git status    # no .env / .dev.vars in the list
   git commit -m "Premium look, photo viewer, checkout payment, OTP, SEO, reviews" && git push
   ```
   Cloudflare rebuilds the Worker after the push. No package installation, no build command.
3. **Admin → Settings:** change the announcement "Order on WhatsApp"; enter your real WhatsApp number; add TikTok / YouTube links if you have them.
4. **Admin → Products → Photos:** upload product photos. **Admin → Customers → Reviews:** add real reviews.
5. **Environment variables:** none new. Card payments need the PayFast secrets (`PAYFAST_MERCHANT_ID`, `PAYFAST_SECURED_KEY`); email codes need the SMTP secrets (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`) – described in `docs/PAYMENT_GATEWAYS.md` and `docs/CLOUDFLARE_DEPLOYMENT.md`. Never commit `.env` or `.dev.vars`.

## 4. Testing
Local Cloudflare Workers runtime, PostgreSQL, mail catcher, PayFast stand-in.

| Suite | Result |
|---|---|
| End-to-end (orders, stock, coupons, PayFast paid/failed/forged, bank proof, admin, security, emails, sign-up with code) | **98 / 98** |
| Part 1 features | **110 / 112** – the 2 others describe the old numbers section (now automatic) – changed on purpose |
| Part 2 features (readability 19 pages × 5 sizes, contact form, home without repeats…) without the removed WhatsApp-ordering checks | **50 / 50** |
| Part 3: no decorations / patterns, 2 section backgrounds, one button colour; readability + no overflow on 10 pages × 4 sizes; logo loader (slow start shown, removed after, no flash on fast pages); no WhatsApp ordering anywhere, WhatsApp only for questions; checkout Online default + PayFast, COD hides PayFast, back again, same total, online order → PayFast → cancelled → failed → retry → paid; COD order; 3 photos uploaded → gallery, thumbnails, viewer (next, keys, zoom, swipe, true proportions, Esc), photo on cards / cart / checkout / og:image / hero; numbers from real counts, "500+" with 526 products, hide option; reviews hidden when none, 4 added in admin, hidden one not shown, stars only when given, arrows; category menu keeps its position; SEO titles / descriptions unique, canonical, valid JSON-LD, real price and stock, noindex rules, 404, sitemap counts, robots.txt, one h1, alt texts; OTP sign-up (code by email, no account before code, hash only, 60 s resend wait, wrong-code tries, digits only, new code replaces old, expiry, single use, direct sign-up blocked), 5 wrong tries lock, code log-in (unknown email gets same answer, no email), codes not in logs, password log-in still works; no JavaScript errors | **83 / 83** |
| At most 5 codes per hour per email | **1 / 1** |
| Without PayFast keys and without SMTP: Online greyed out + COD selected, server refuses online orders, sign-up/log-in work without codes | **5 / 5** |

**Not tested (needs your accounts):** your live site and Neon database, real PayFast, real email delivery (codes, contact
emails), Google's own reading of the structured data, and how your product photos will look.
