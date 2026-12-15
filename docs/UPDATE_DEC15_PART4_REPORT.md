# Zeekaboo – update of 15 December 2026, part 4

This update builds on part 3 (`Zeekaboo-Update-Dec15-Part3.zip`). Your database stays PostgreSQL on Neon through Hyperdrive. No table is dropped and no product, customer or order is deleted or overwritten.

## 1. What changed

| # | Request | What was done |
|---|---|---|
| 1 | Loader too slow | The shop's start-up data and the home page data are now kept in the Worker's memory. They are fresh for 20 seconds. After that, the saved copy is sent at once while a new one is read in the background. Before, 6–10 database queries ran on every page view.<br>Search-engine tags are kept for 60 seconds per page.<br>Saving anything in the admin panel clears these copies, so admin changes show at once.<br>The logo screen now shows only on the **first** page of a visit, and only if that page takes longer than 0.3 s. It disappears as soon as the header is drawn. There is no fixed delay. Products then load in place.<br>Later pages show a thin pink bar at the top instead of the full screen.<br>Adding to cart, the cart and the filters never show the full-screen loader. Only placing an order shows "Placing your order…". |
| 2–3 | Premium design with brand colour; typography | A "brand layer" was added on top of the clean base. Each brand colour has one job:<br>• berry for delivery banners<br>• gold for offers<br>• teal for "new"<br>• deep purple for structure and numbers<br>• pink for actions<br>There are soft tinted backgrounds for category rows, reviews and category tiles.<br>Fonts: **Quicksand** (headings, numbers, wordmark) and **Nunito** (text), both hosted with the site under the OFL licence. Fredoka was removed, so there are now 2 font families instead of 3. |
| 4 | Remove WhatsApp ordering completely | Removed:<br>• the floating WhatsApp button<br>• the "Join on WhatsApp" link under the newsletter<br>• the WhatsApp social icon<br>• "Questions? WhatsApp us" in the menu<br>• the WhatsApp button in "Come and visit us"<br>• the WhatsApp button and text on the order page<br>• "call or WhatsApp you" in checkout, the order page and order emails<br>The server also leaves out:<br>• top-bar messages that mention WhatsApp (your live top bar still has "Order on WhatsApp", which is now hidden automatically)<br>• WhatsApp sentences in home slides<br>• "order on WhatsApp" sentences on info pages<br>Migration 008 replaces the two old default texts in the database.<br>WhatsApp stays **only as a support contact** on the Contact page, and in the returns text ("send us a photo on WhatsApp"). |
| 5 | Hero slider | Four designed slides come first:<br>• **Coming soon:** new toys on the way, with "Get notified" taking the visitor to the newsletter.<br>• **Free delivery across Pakistan:** an original Zeekaboo drawing of a phone with a map pin and route, a parcel, a truck and a stopwatch, in berry and gold.<br>• **Play, learn and grow:** category chips with real toy counts.<br>• **Special offers:** "Up to X% off" with the real biggest discount.<br>Your admin slides follow them.<br>The wording comes from your settings. With "Free delivery over Rs 5,000" the slide says exactly that. If free delivery is switched off, the slide is not shown. If no toy has a lower price, there is no offers slide.<br>The slider has autoplay, arrows, dots, swipe and keyboard, and pauses on mouse-over. It is responsive.<br>To change the order or hide slides, edit `heroSlides` in `public/assets/js/site-config.js`. |
| 6–7 | Real photos, 500+ products | I cannot download photos or videos, and I must not invent prices or stock. So I built tools that let **you** load your real catalog quickly. **Admin → Products → "Import many (CSV + photos)"** (details in section 3). |
| 8 | Product page gallery | Up to 12 photos per product (3–5 recommended), with:<br>• thumbnails (scroll sideways on phones)<br>• previous / next arrows on the big photo<br>• a "2 / 4" counter<br>• swipe on phones<br>• click / tap to open the zoom viewer (from part 3)<br>The other photos preload after the page shows. |
| 9 | Bigger home page | New order of sections:<br>slider → trust row → categories → top picks → **free delivery banner** → special offers → new arrivals → **category rows** (STEM, Dolls, Cars & RC, Outdoor, Games, Soft toys) → **New / Offers / Coming soon cards** → best sellers → shop by age → numbers → reviews → **videos** → visit us → newsletter → footer.<br>A toy is never shown twice. A category row appears only when that category has 4 toys not already shown.<br>All home data comes in **one** request (`/api/home`) and no more than ~70 products are drawn. |
| 10 | Reviews like the reference | Each card can show:<br>• the product photo<br>• stars<br>• the date<br>• a title<br>• the review text<br>• the name and city<br>• a **verified tick**, only when the order number you enter is a real, not-cancelled order in your shop<br>• the product name<br>The cards are in a slider with arrows.<br>"4.8/5 based on N reviews" is worked out from your real published ratings and only shown when 3 or more reviews have stars. Nothing is invented and no rating is added to Google data.<br>New fields: Admin → Customers → Reviews (needs migration 007). |
| 11 | Video section | "Play, explore & discover": tall cards in a sideways row.<br>Add videos in **Admin → Settings → Videos**, one per line as `Title \| link \| poster`. The link can be a YouTube link or an https link to an .mp4 file. You can also upload a poster picture.<br>Nothing loads until a card is tapped, and only one video plays at a time. YouTube uses its privacy mode (youtube-nocookie).<br>The section is hidden while empty. |
| 12 | Promo banners | Each has its own layout:<br>• the berry **delivery strip** (free delivery, delivery times, COD, online payment, all from your settings)<br>• a teal **New arrivals** card (real count)<br>• a gold **Special offers** card (real % and count, only if offers exist)<br>• a purple **Coming soon** card (newsletter) |
| 13 | Categories | Tiles in four soft brand tints with toy counts. Category photos from Admin replace the drawings. The category menu keeps its scroll position (from part 3). |
| 14 | Footer | Dark footer with:<br>• the newsletter, columns and social icons<br>• the logo on a white tile<br>• a large **ZEEKABOO** wordmark at the very bottom, dark on near-black like the reference<br>The wordmark is drawn as a scalable picture fitted to the page width, so it is never cut off on any screen (tested at 1366, 820, 390 and 320 px). |
| 15 | "Continue shopping" / cart | **Cart drawer:** Checkout is the one main button. "Continue shopping" is a small link that only closes the cart, so you stay on the same page.<br>**Online payment:** the cart is **kept** while the customer is on PayFast. If the payment fails or is cancelled, the toys stay in the cart and the page says so.<br>If the customer returns to checkout, a notice offers "Pay for order ZK-…" instead of silently creating a duplicate order.<br>The cart is emptied only when the shop's server confirms the payment. That happens on the order page, or on the next page view if the customer never came back.<br>**Cash on delivery / bank transfer:** the cart is emptied as soon as the order is placed.<br>"Continue shopping" appears on finished orders, not on failed payments. |
| 16 | Payment | Unchanged from part 3: Online payment (default, PayFast underneath) or Cash on Delivery. Bank transfer appears only when you set it up. |
| 17–20 | Responsive, all pages, SEO, performance | Tested at 1366 / 820 / 390 / 320 px: no sideways scrolling, and text contrast passes on the home, shop, product and contact pages.<br>SEO from part 3 is unchanged, now with a 60 s cache.<br>Images load lazily and videos only on tap. |

## 2. Files

**New:**
- `database/migrations/007_review_details.sql`
- `database/migrations/008_no_whatsapp_ordering_texts.sql`
- `public/assets/fonts/quicksand.woff2` (Quicksand variable font, OFL; downloaded from the npm package `@fontsource-variable/quicksand` 5.3.1)
- `public/assets/js/store/sections/home/category-rows.js`
- `public/assets/js/store/sections/home/promos.js`
- `public/assets/js/store/sections/home/videos.js`
- `docs/UPDATE_DEC15_PART4_REPORT.md`

**Removed:**
- `public/assets/fonts/fredoka.woff2` (no longer used)

**Modified – backend:**
- `controllers/store.controller.js`: cache, `/api/home`, WhatsApp text filter, review summary, videos
- `controllers/admin/products.controller.js`: CSV import, photos by SKU
- `controllers/admin/settings.controller.js`: videos
- `routes/admin.routes.js`: new routes, cache clear on admin saves
- `routes/store.routes.js`: `/api/home`
- `services/reviews.js`
- `services/seo.js`: cache
- `services/settings.js`: videos default
- `services/notifications.js`: email wording
- `utils/helpers.js`: `withoutWhatsappOrdering`
- `middleware/security.js`: allows the YouTube privacy player and video / poster links
- `middleware/rate-limit.js`: bulk photo uploads

**Modified – frontend:**
- `public/_headers`: same security policy as `security.js`
- CSS: `premium.css` (brand layer), `footer.css`, `theme.css`, `base.css`, admin `admin-theme.css` and `admin-extra.css`
- Fonts: `fonts.css`, `LICENSE.txt`
- `art.js`
- `site-config.js`: `homeSections`, `heroSlides`, `homeCategoryRows`; the WhatsApp entries were removed
- Store scripts: `loader.js`, `layout.js`, `navigation.js`, `cart.js`
- Store pages: `home.js`, `checkout.js`, `order.js`, `product.js`
- Store components and sections: `footer.js`, `menu-drawer.js`, `hero.js`, `reviews.js`, `visit-store.js`
- Admin scripts: `layout.js`, `views/products.js`, `views/customers.js`, `views/settings.js`
- `tools/pages.config.json` and the regenerated `public/index.html`

**Modified – database and docs:**
- `database/setup.sql` and `schema.sql` (include 007 and 008)
- `database/seed.sql`, `seed/pages.json`, `seed/banners.json` (new default texts)
- `README.md`

**Assets:**
- No stock photos, videos or third-party pictures were added.
- All banner drawings (parcel, phone, truck, stopwatch, gift) are original SVG code inside `hero.js` and `promos.js`.
- Product photos and videos come from you through the admin panel.

## 3. Loading your 500+ products

1. **Admin → Categories:** make sure every category you need exists.
2. **Admin → Products → "Import many (CSV + photos)"** → click "Download an empty template".
3. Fill it in Excel or Google Sheets with these columns:
   - `sku`, `name`, `category`, `price`, `stock`
   - optional: `was_price`, `ages` (`0-2`, `3-5`, `6-8`, `9+`), `description`, `badge`, `top_pick`, `show`

   Every product needs its own SKU. Only put a `was_price` if the toy really had that higher price.
4. Save the file as CSV and choose it in the import screen.
5. The import first **checks** the file without saving anything. It shows each row as "will be added", "will be updated" or "problem", with the reason.
6. Click **Import**. Rows with an existing SKU update that product; empty cells keep the current value, and a stock change is logged in the stock history. Nothing is ever deleted.
7. **Photos:** name each file after its SKU, for example `ZK-101.jpg` (main photo), `ZK-101-2.jpg`, `ZK-101-3.jpg`. Select them all at once; they upload 4 at a time and are matched to their products automatically. Files whose name matches no SKU are listed so you can fix them.

## 4. GitHub and Cloudflare steps

1. Unzip `Zeekaboo-Update-Dec15-Part4.zip` and copy everything inside `zeekaboo-final/` over your local copy of the repository. Also **delete** `public/assets/fonts/fredoka.woff2`.
2. Push the changes:
   ```bash
   git add -A
   git commit -m "Dec 15 part 4: speed, WhatsApp ordering removed, brand design, import, reviews, videos"
   git push
   ```
   Workers Builds deploys automatically. No new environment variables or secrets are needed, and there is no new build step.
3. Run the new migrations once in the Neon **SQL Editor**, in this order:
   - paste and run `database/migrations/007_review_details.sql`
   - paste and run `database/migrations/008_no_whatsapp_ordering_texts.sql`
   - record them:
     ```sql
     INSERT INTO schema_migrations(name) VALUES ('007_review_details.sql'), ('008_no_whatsapp_ordering_texts.sql') ON CONFLICT DO NOTHING;
     ```
   Both are safe to run more than once. If 005 / 006 from part 3 are not run yet, run them first.
4. Recommended, in the admin panel:
   - **Settings → Top bar messages:** remove "Order on WhatsApp" (it is already hidden automatically).
   - **Settings → Videos:** add your own videos.
   - **Customers → Reviews:** add the title, product SKU, order number and date to real reviews.

**Note:** if you change data directly in the database (not through the admin panel), the shop shows it within about 20 seconds.

## 5. Testing (honest)

**Where the tests ran:** this machine, on Cloudflare's local Workers runtime (`wrangler dev`), with a local PostgreSQL 16, a stand-in for PayFast's servers and a local mail catcher.

**Not tested:**
- the live zeekaboo.com site, Neon or Hyperdrive
- real PayFast
- real email sending
- real YouTube or .mp4 playback: this machine has no internet, so the tests only checked that the correct player address is loaded when a card is tapped

**Results** (each suite started on a freshly reset database):

| Suite | Result |
|---|---|
| New part 4 suite (`new14`) | 87/87 |
| End-to-end shop flows (`flows13`) | 98/98 |
| Part 3 suite (`new13`) | 82/82 |
| Without PayFast / SMTP keys | 5/5 |
| OTP hourly limit | passed |
| Part 2 suite | 47/50 |
| Part 1 suite | 108/112 |

The `new14` suite covered: CSV dry run, import and update; photos by SKU; cache; loader timing on desktop and phone; WhatsApp removal on 8 pages; hero data; autoplay pause; no repeated toys; reviews and the verified tick; videos; gallery arrows and swipe; the PayFast fail → cart kept → pay → cart emptied flow; COD; fonts; wordmark fit; overflow and contrast at 4 widths.

Three test expectations were updated because you asked for these changes in this round: the extra designed slides, no floating WhatsApp button, and coloured sections.

The remaining failures in the older suites are all intended changes:
- **Part 2 suite:**
  - It still looks for WhatsApp links on the home page.
  - It expects the old "call or WhatsApp" message.
  - It edits the database directly and reloads at once, so the 20 s cache applies (checked separately: the change shows after ~20 s).
- **Part 1 suite:**
  - It expects the WhatsApp social icon (removed).
  - It expects the two numbers-section checks changed in part 3.

**Also checked:**
- Migrations 007 and 008 ran twice on the test database without errors.
- 008 replaced the old default texts on a copy of the old seed data.
- A fresh `setup.sql` + `seed.sql` install works.
- `wrangler deploy --dry-run` builds (2.8 MB, 620 KB gzipped).
