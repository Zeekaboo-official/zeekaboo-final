# Zeekaboo – update of 15 December 2026, part 5

This update builds on part 4 (`Zeekaboo-Update-Dec15-Part4.zip`).

- **No database change.** There is no new migration, no new environment variable and no new secret.
- No table, product, customer or order is touched.
- If migrations 007 and 008 from part 4 have not been run yet, run them first (see `UPDATE_DEC15_PART4_REPORT.md`).

## 1. What changed

| # | Request | What was done |
|---|---|---|
| 1 | Hero slider: slides after the 3rd | **Before:** the four slides from Admin → Settings → Home page slides ("Everything kids love", "Toys on sale", "Gifts they'll remember", "Visit our store") were drawn in the old plain style: a grey background and a white circle with a cartoon.<br>**Now every slide uses the same designed layout.** Each slide gets its own brand background from its colour setting:<br>• aqua → deep teal<br>• pink → soft pink<br>• gold → warm cream/gold<br>• lavender → lavender<br>Each slide also gets its own original drawing (gift, price tag, Zeekaboo shop front, character). If a slide has its own photo, the photo is used instead.<br>"Coming soon" and "Toys for every age" got their own drawings (parcel with NEW tag; blocks, ball and car), so no picture repeats.<br>The admin slide "Toys on sale" is skipped while the designed "Up to X% off" slide is shown, so the same offer does not appear twice.<br>Other fixes: the invisible "TOYS FOR EVERY AGE" label is visible again; "Up to 13% off" is no longer pink-on-gold; all slides have the same height; on phones there are smaller pictures and at most 4 category chips.<br>Autoplay, smooth sliding, arrows, dots, swipe and pause on mouse-over were all checked on every slide at 1366, 820 and 390 px. |
| 2 | Header and category bar | The header stays at the top while scrolling (tested).<br>**Bug fixed:** on a category page the category bar jumped back to the start. Reason: the current category was marked only after the bar had been set up, and the smooth scrolling animation undid the jump. Now the bar opens with the chosen category in view and keeps its place when moving between categories.<br>Arrows and slow automatic scrolling work as before. |
| 3 | Footer | **Removed:** the "Cash on Delivery" label, and the "Cash on Delivery" sentence in the footer description.<br>**New white logo** (`assets/images/logo-white.svg`): colour icon with white lettering, made from your logo file. It sits straight on the dark footer, with no white box.<br>TikTok and YouTube icons appear next to Facebook and Instagram **as soon as their profile links are entered** in Admin → Settings → Social media. I did not invent profile addresses, because an icon without a real link would be a broken link.<br>All footer links were tested (each opens with status 200), along with hover effects, the newsletter form, and the large ZEEKABOO wordmark. |
| 4 | Missing home page sections | **New sections:**<br>• **Trending now:** toys ordered most in the last 30 days (real orders; hidden while there are none).<br>• **Popular toys by age:** tabs for 0–2, 3–5, 6–8 and 9+.<br>• **Recently added**.<br>• **Why families choose Zeekaboo:** brand section with the white logo and real facts from your settings.<br>**Category rows** (Learning & STEM, Dolls & Pretend Play, Cars & RC, Outdoor & Ride-ons, Games & Puzzles) now appear whenever the category has toys. Before, they needed 4 toys not shown elsewhere, so with your current catalogue they never appeared.<br>Special offers and trending always appear when they really exist.<br>**Order of sections:**<br>slider → trust row → categories → top picks → best sellers → new arrivals → trending → by age → delivery banner → category rows → special offers → New / Offers / Coming soon cards → reviews → videos → shop by age → recently added → brand section → numbers → visit us → newsletter → footer.<br>The **newsletter** is at the top of the footer, on every page. |
| 5 | Reviews and feedback | The section is always visible.<br>**"Write a review" form:** stars, name, city, title, text and optional order number.<br>What customers send is saved but **not shown until you publish it** in Admin → Customers → Reviews. Waiting reviews are marked there with a red border and "Not shown on the website yet".<br>Published reviews show in the slider, with the "Verified purchase" tick when the order number is real.<br>No review is invented. Customer photos are not shown, because none exist. |
| 6 | Real product photos, 500+ products | See section 3. |
| 7 | Mobile | Every store page was checked on a phone (390 px) and on desktop: the page draws fully, with no sideways scrolling.<br>The slider and footer were also checked at 820 px, and the admin pages on a phone.<br>Age tabs become a 2×2 grid on phones. |
| 8 | Loading screen | **The Zeekaboo logo is back:** the logo screen now appears on **every** page that needs more than 0.3 s to start, not only the first page of a visit.<br>It disappears as soon as the page is drawn.<br>Fast pages never flash it (tested). On a phone the logo is shown centred (tested with a slowed-down page). |
| 9 | Speed | The caching from part 4 stays.<br>Home page sections still come in one request. Images are lazy-loaded; videos load only on tap. |
| 10–11 | Broken pages, clean addresses, SEO | **New clean addresses:**<br>• `/product/<name>`<br>• `/category/<name>`<br>• `/shop` and `/shop?q=…`<br>• `/about`, `/contact`, `/shipping-delivery`, `/returns-refunds`, `/privacy-policy`, `/terms-and-conditions`<br>• `/checkout`, `/order/<number>`, `/track-order`<br>• `/account`, `/login`, `/register`, `/forgot-password`, `/reset-password`<br>**Before:** `/pages/product-details.html?p=…`.<br>**Every old address still works:** the server sends a permanent 301 redirect to the new one, so Google results and shared links are not lost.<br>The following use the clean addresses: canonical links, breadcrumbs, structured data, `sitemap.xml`, `robots.txt`, order emails, the PayFast return page and the password-reset email.<br>Custom pages made in Admin → Pages (`/page/<name>`) now also get their own title and description.<br>The live address stays `BASE_URL = https://zeekaboo.com` (in `wrangler.jsonc`). The only localhost address in the configuration is Hyperdrive's `localConnectionString` in `wrangler.jsonc`, which is used only by `npm run dev` on a computer.<br>The default fallback address in `backend/config/index.js` is now `https://zeekaboo.com` instead of localhost. |
| 12 | Admin | Every admin page opens on desktop and phone without errors or sideways scrolling (tested). Admin login is covered in section 4. |

## 2. Files

**New:**
- `public/assets/js/addresses.js` (address rules, used by the browser and the server)
- `public/assets/js/store/sections/home/more-rows.js` (trending, by age, recently added, brand section)
- `public/assets/images/logo-white.svg`
- `docs/UPDATE_DEC15_PART5_REPORT.md`

**Modified – backend:**
- `routes/site.routes.js`: clean addresses, 301 redirects, sitemap, robots
- `routes/store.routes.js`: `POST /api/reviews`
- `controllers/store.controller.js`: home data for trending, recently added and age groups; feedback form
- `controllers/payments.controller.js`: PayFast return to `/order/…`
- `services/seo.js`, `services/catalog.js` (trending), `services/reviews.js` (feedback form), `services/notifications.js` (email links)
- `middleware/rate-limit.js`: limit on feedback reviews
- `config/index.js`: default address

**Modified – frontend:**
- Address and page scripts: `links.js`, `site.js`, `site-config.js` (section order, category rows)
- Store scripts: `core.js`, `loader.js`, `navigation.js`, `pages/home.js`
- Components and sections: `category-menu.js`, `footer.js`, `hero.js`, `reviews.js`
- Admin: `views/customers.js`
- CSS: `premium.css`

**Modified – other:**
- `wrangler.jsonc`: the clean addresses are added to `run_worker_first`
- `tools/pages.js`, `tools/pages.config.json`
- All page files in `public/pages/`, `public/admin/` and `public/index.html` were regenerated by `npm run pages`. They now load `addresses.js`; there are no other changes.
- `README.md`

**Removed:** none.

## 3. Product photos and 500+ products – what I can and cannot do

The product pictures on the site are drawings because **the products in your database have no photos yet**.

- I cannot download toy photos here: the workspace has no internet access to image sites.
- I also must not use other shops' photos, or invent products, prices or stock (your own instructions).

The site already shows real photos everywhere as soon as they are uploaded: cards, product gallery (3–5 photos, thumbnails, arrows, zoom, swipe), slider and reviews. To add them:

1. **Admin → Products → "Import many (CSV + photos)"**: upload your full product list from Excel or Google Sheets (CSV), including SKU, name, category, price, stock, ages and description.
2. In the same screen, select all photos at once, named by SKU: `ZK-101.jpg`, `ZK-101-2.jpg`, `ZK-101-3.jpg`. Each photo is attached to its product automatically.

Single products can also get photos in Admin → Products → Edit.

## 4. Admin login (secure)

- Admin address: **https://zeekaboo.com/admin/**
- The login email and password are **yours**. They are never stored in the code or in GitHub, so I cannot see or give them to you.

**First owner account (if none exists yet):**
1. Cloudflare dashboard → Workers & Pages → `zeekaboo-final` → Settings → Variables and Secrets → add these as **Secret**:
   - `ADMIN_EMAIL` = your email
   - `ADMIN_PASSWORD` = a strong password (at least 10 characters)
2. Deploy, then open `/admin/` and log in with them. The owner account is created on this first login.
3. Delete the `ADMIN_PASSWORD` secret afterwards.

**Forgot the password / locked out:**
1. Add these secrets:
   - `ADMIN_RESET` = `true`
   - `ADMIN_EMAIL` = the owner email
   - `ADMIN_PASSWORD` = a new password
2. Deploy, then log in once with the new password.
3. Delete `ADMIN_RESET` and `ADMIN_PASSWORD`.

**Extra staff logins:** Admin → Users.

## 5. GitHub and deployment

1. Unzip `Zeekaboo-Update-Dec15-Part5.zip` and copy everything inside `zeekaboo-final/` over your repository. Nothing needs to be deleted.
2. Push the changes:
   ```bash
   git add -A
   git commit -m "Dec 15 part 5: slider, footer, clean URLs, home sections, reviews form, loader"
   git push
   ```
   Workers Builds deploys automatically.
3. After deploying:
   - Open https://zeekaboo.com/product/ followed by any product name, and https://zeekaboo.com/about.
   - Check that an old address like https://zeekaboo.com/pages/about.html moves to `/about`.
   - In Google Search Console, resubmit `https://zeekaboo.com/sitemap.xml`.
4. Admin → Settings → Social media: paste your TikTok and YouTube profile links to show those icons.
5. Optional: in Admin → Settings → Home page slides, give each slide a photo of your own for an even richer slider.

## 6. Testing (honest)

**Where the tests ran:** Cloudflare's local Workers runtime (`wrangler dev`) with a local PostgreSQL 16 and stand-ins for PayFast and email. Every suite started on a fresh test database.

**Not tested:** the live site, Neon, real PayFast, real email, and real YouTube playback.

**Results:**

| Suite | Result |
|---|---|
| New part 5 suite | 71/71 |
| Part 4 suite | 87/87 |
| Order flows | 98/98 |
| Part 3 suite | 82/82 |
| OTP hourly limit | passed |
| Without PayFast / SMTP keys | 5/5 |
| Part 1 suite | 108/112 |
| Part 2 suite | 43/50 |

The part 5 suite covered:
- 18 store pages at desktop and phone size
- old → new redirects
- SEO tags and sitemap
- every slider slide at 3 widths: own background, nothing cut off, autoplay past slide 3, arrows
- sticky header and the category bar
- footer: no COD text, white logo, social icons, all links, newsletter
- the logo loader on a slow phone page and no flash on fast pages
- all requested home sections, trending from a real order, age tabs
- the feedback form → admin approval → shown
- header search
- all admin pages on a phone
- no script errors

Some test expectations were updated for the new addresses (for example `/account` instead of `/pages/account.html`).

The remaining failures in the oldest suites are intended changes:
- They expect the WhatsApp icon and WhatsApp links (removed at your request).
- They expect the numbers-section switch from part 1 (changed in part 3).
- They expect "no toy may appear in two rows", while category rows and "by age" tabs now show a category's own toys.
- They expect special offers only with 4+ unseen toys (now shown whenever real offers exist).
- They expect the old "call or WhatsApp" message.

**Also checked:** `npm run check` passed, and `wrangler deploy --dry-run` builds (2.8 MB, 622 KB gzipped).
