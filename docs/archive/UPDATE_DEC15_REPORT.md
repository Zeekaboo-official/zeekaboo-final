# Zeekaboo – Website update (15 December 2026)

What changed in this update, which files to put on GitHub, the payment report and the test report.
Everything was done inside your existing project (`zeekaboo-final`): same folders, same file names, same Express +
Cloudflare Workers + PostgreSQL (Neon) setup, no new packages.

---

## 1. What was done

| # | Request | Result |
|---|---|---|
| 1 | Top bar colour | Solid **logo pink** (`#D62D60`, the darker shade of the logo's pink `#F7457A`). White text on it has a contrast of 4.8 : 1 (easy to read). Messages, star icons and the scrolling are unchanged. |
| 2 | Typography | Fonts checked: Fredoka (headings) and Nunito (text) load from `assets/fonts/` on every page (tested). Kept the same fonts and weights. Improved: heading line height (no cramped 2-line headings), product names limited to 2 lines so cards line up, stronger prices, sale % label, button letter-spacing, search placeholder, footer headings and links, newsletter form. |
| 3 | Menu beside the logo | Header order is now **Menu · Logo · Search · Location · Account · Cart**. "Menu" opens a panel from the left (laptop and phone): every category from the admin panel with its toy count; each category opens to show its **age groups** (only the age groups that really have toys in it, from your product data); then Shop by age, Offers (New arrivals, On sale, Top picks) and Help (Track order, Visit our store, My account, WhatsApp). No categories were invented or changed. "Track your order" moved from the header into the menu and footer. |
| 4 | Real product images | **Not added – see section 5.** The site already shows photos when they are uploaded (Admin → Products → photos). Cards now give photos and cartoons exactly the same square space. |
| 5 | Category-wise listing | All toys, category pages and search use the same layout: breadcrumb, title, description, toy count, filter column, sort, product grid. Cards: picture, badge (Best seller / New / Sale from the admin panel), age, name, price, old price + real % off, Add to cart, link to details. No ratings (your data has none, so none were invented). No wishlist (the site has none). |
| 6 | Filters + sorting | Category (several at once), Age group (several), Price range (min / max), Availability (in stock / out of stock), Product type (New arrivals, Top picks, On sale, Best sellers). Sort: Featured, Newest first, Price low–high, Price high–low, Name A–Z, Best selling. Filters combine; chips show what is active; "Clear filters"; the count updates; filters stay in the page address. On phones and tablets the filters open in a panel. "Best sellers" and "Best selling" appear only once you have real sales (from your orders). |
| 7 | Category pages | Same layout as above, with the current category highlighted in the filter column; unknown categories show the not-found page. |
| 8 | Numbers section | Added between "New arrivals" and "Visit our store": two big numbers with a heading and a short text each, on the brand's dark purple. Figures, labels and texts are edited in **Admin → Settings → Numbers section** and the section is **off until you switch it on**, so no unconfirmed figure appears on the live site. Your suggested texts (2,500+ Happy Orders, 500+ Toys & Products) are filled in as drafts. The reference screenshot did not come through with your message, so the layout follows your written description. |
| 9 | Footer | Newsletter row, then 4 columns: **Brand** (logo, description, address, hours, phone, email, social icons) · **Customer support** (Contact us, About us, Shipping & delivery, Returns & exchange, Track your order) · **Shop** (All toys, every category, Sale) · **Useful links** (My account, My orders, Shopping cart, Privacy policy, Terms & conditions). There is no FAQ or Wishlist page in the site, so none is linked. |
| 10 | Social icons | Facebook, Instagram, TikTok, YouTube, WhatsApp. Each icon appears only when its link is filled in **Admin → Settings** (YouTube link field added). WhatsApp uses your WhatsApp number. No links were invented: Facebook and Instagram use the links already in your settings, TikTok and YouTube are empty until you add them. |
| 11 | Newsletter | "Stay in the Loop!" form. Checks the email in the browser and on the server, saves it in the new `newsletter_subscribers` table, says "Thank you" or "already on our list", never saves the same email twice, ignores spam bots, limited to 10 sign-ups per hour per connection. You see, search, remove and download (CSV) the list in **Admin → Customers → Newsletter subscribers**. No outside email service is used, so there are no API keys. |
| 12 | Card payment | Checkout shows **Cash on Delivery · Debit card · Credit card · Bank transfer · PayFast**. See section 4. |

## 2. File change report

### A. Modified files

| File | What changed | Why / feature |
|---|---|---|
| `backend/services/catalog.js` | New filters (several categories / ages, min/max price, stock, type new/featured/sale/best), "best" sort from real sales, `categoryAges()`, `hasSales()` | Filters & sorting (6), menu age groups (3) |
| `backend/controllers/store.controller.js` | Start-up data adds category age groups, `hasSales`, `paymentOptions`, numbers section; new `subscribe` handler | 3, 6, 8, 11, 12 |
| `backend/routes/store.routes.js` | `POST /api/newsletter` | 11 |
| `backend/middleware/rate-limit.js` | Newsletter limit (10 per hour) | 11 |
| `backend/services/orders.js` | Five checkout choices (`PAYMENT_OPTIONS`, `paymentOptions()`), the customer's choice saved in the order timeline | 12 |
| `backend/services/settings.js` | Defaults for YouTube link and the numbers section | 8, 10 |
| `backend/controllers/admin/settings.controller.js` | Saves YouTube link and numbers section (checked) | 8, 10 |
| `backend/controllers/admin/customers.controller.js` | Subscribers list, CSV, remove | 11 |
| `backend/routes/admin.routes.js` | `/api/admin/subscribers`, `.csv`, `DELETE` | 11 |
| `database/schema.sql`, `database/setup.sql` | Include migration 003 | 11 |
| `database/seed/settings.json` | Empty `youtube` link | 10 |
| `public/assets/js/store/pages/shop.js` | New listing page: filter column / phone panel, chips, sort, counts, address keeps filters | 5, 6, 7 |
| `public/assets/js/store/product-card.js` | Same-size picture, alt text, % off label, 2-line names | 4, 5 |
| `public/assets/js/store/components/header.js` | Menu button left of the logo | 3 |
| `public/assets/js/store/components/footer.js` | New footer columns, social icons, newsletter form | 9, 10, 11 |
| `public/assets/js/store/layout.js` | Adds the menu panel and footer form to every page | 3, 11 |
| `public/assets/js/store/core.js` | Menu icon, checkout payment choice texts | 3, 12 |
| `public/assets/js/store/pages/checkout.js` | Five payment choices; ones not set up are shown greyed out | 12 |
| `public/assets/js/site-config.js` | Header buttons order, footer link lists, newsletter texts, numbers section in the home order | 3, 8, 9, 11 |
| `public/assets/js/admin/views/settings.js` | YouTube link, Numbers section card, clearer PayFast / bank notes | 8, 10, 12 |
| `public/assets/js/admin/views/customers.js` | "Accounts / Newsletter subscribers" tabs | 11 |
| `public/assets/css/store/theme.css` | `--pink-deep` colour | 1 |
| `public/assets/css/store/header.css` | Top bar colour, Menu button, menu panel, search text | 1, 2, 3 |
| `public/assets/css/store/products.css` | Listing layout, filters, chips, card typography, square pictures | 2, 4–7 |
| `public/assets/css/store/footer.css` | Newsletter, columns, social icons | 9–11 |
| `public/assets/css/store/home.css` | Numbers section | 8 |
| `public/assets/css/store/base.css` | Heading line height, button and section text | 2 |
| `public/assets/css/store/checkout.css` | Greyed-out choices, Visa / Mastercard labels | 12 |
| `public/assets/css/store/responsive.css` | Footer columns on tablet / phone | 9, 14 |
| `public/assets/css/store/pages.css` | Removed an unused duplicate `.fsoc` rule (now in footer.css) | 10 |
| `public/index.html`, all 18 files in `public/pages/` | Regenerated by `npm run pages`: load `menu-drawer.js` (and `stats.js` on the home page) | 3, 8 |
| `tools/pages.config.json` | Lists the two new scripts | 3, 8 |
| `docs/PAYMENT_GATEWAYS.md` | Five choices, why cards were hidden, merchant requirements | 12 |
| `wrangler.jsonc` | **Your Neon password removed** from `localConnectionString` (see section 3, step 1) | Security |

### B. New files

| File | Purpose | Required? |
|---|---|---|
| `public/assets/js/store/components/menu-drawer.js` | The Menu panel | Yes |
| `public/assets/js/store/sections/home/stats.js` | Numbers section | Yes |
| `backend/services/newsletter.js` | Saving / listing / removing subscribers | Yes |
| `database/migrations/003_newsletter.sql` | Creates the `newsletter_subscribers` table (only adds a table) | Yes – run once in Neon |
| `.gitignore` | Stops `.env`, `.dev.vars` and `node_modules` from being uploaded to GitHub | Strongly recommended |
| `docs/UPDATE_DEC15_REPORT.md` | This report | Optional |

### C. Important files not changed
`worker/index.js`, `backend/app.js`, `backend/db/*`, `backend/services/payments/payfast.js`, `backend/controllers/payments.controller.js`,
`backend/routes/payments.routes.js`, `backend/services/storage.js`, all admin pages except Settings and Customers,
`database/migrations/001_schema.sql`, `002_checkout_address.sql`, `database/seed.sql`, products, categories, prices,
logo (`assets/images/logo.svg`, `mark.svg`), fonts, `package.json`, `package-lock.json`, WhatsApp buttons and links, hero slider, cart.

### D. Removed files
None.

## 3. GitHub update guide

**Step 1 – first, change your Neon password (important).** The `wrangler.jsonc` in your public GitHub repository contains
your Neon database password (in `localConnectionString`). Anyone can read it. In Neon: **Roles → neondb_owner → Reset password**.
Then in Cloudflare: **Workers & Pages → Hyperdrive → zeekaboo-db → Edit** and paste the new connection string (use the
**direct** one, without `-pooler`, ending in `?sslmode=require`). The new `wrangler.jsonc` in this ZIP no longer contains it.
(It stays in the repository's old history; resetting the password is what makes it harmless.)

**Step 2 – run the database update once** (before or right after uploading): Neon → **SQL Editor** → paste the whole of
`database/migrations/003_newsletter.sql` → **Run**, then run this line too:
```sql
INSERT INTO schema_migrations(name) VALUES ('003_newsletter.sql') ON CONFLICT DO NOTHING;
```
It only creates one new table; nothing existing is changed or deleted. Until it is run, the site works normally and the
newsletter form says "Sign-up is not available right now".

**Step 3 – upload the files to GitHub** (`Zeekaboo-official/zeekaboo-final`). Easiest in the browser:
**Add file → Upload files**, drag in the folders from the ZIP (`backend`, `database`, `docs`, `public`, `tools`) plus
`wrangler.jsonc` and `.gitignore`, then **Commit changes**. GitHub replaces files with the same name and adds the new ones.
GitHub accepts up to 100 files per upload: upload `public` on its own, then the rest.

With Git on a computer:
```bash
git clone https://github.com/Zeekaboo-official/zeekaboo-final.git
cd zeekaboo-final
# copy the contents of the ZIP's Zeekaboo-Website folder over this folder, then:
git add -A
git status            # check: no .env or .dev.vars in the list
git commit -m "Menu, filters, footer, newsletter, numbers section, card payment options"
git push
```

**Do not upload:** `.env`, `.dev.vars`, `node_modules/`, `.wrangler/`. The ZIP contains none of them.

**Packages:** none added. **Environment variables:** none new. Cloudflare rebuilds the Worker after the push (Workers Builds).
For card payments you still need the PayFast secrets (section 4).

## 4. Payment gateway report

**Why the card option was not showing:** the checkout only listed methods that were switched on **and** ready. PayFast
(cards, JazzCash, Easypaisa) is only ready when the secrets `PAYFAST_MERCHANT_ID` and `PAYFAST_SECURED_KEY` exist on the
server. They are not in your project (correctly – secrets don't belong in the code), and they were not set on the Worker,
so the card option was hidden. Bank transfer was hidden for the same reason: no bank details in Admin → Settings.

**What was changed:**
- Checkout now shows five choices: Cash on Delivery, **Debit card**, **Credit card** (both with Visa / Mastercard marks),
  Bank transfer, **PayFast** (JazzCash, Easypaisa, bank account).
- A choice that is switched on but not set up yet is shown greyed out with "Not available yet – coming soon" and the
  server refuses it, so no customer can place a card order that cannot be paid.
- Debit card, Credit card and PayFast all use the existing, real PayFast integration (`GetAccessToken` → PayFast's secure
  page → signed return + IPN, `validation_hash` checked on the server, amount checked, each payment recorded once,
  transaction ID saved, failed / cancelled payments marked **Failed** with a "Pay now" button to try again). The chosen
  option is saved in the order timeline ("Order placed (Debit card via PayFast)").
- No card form on the website, no card numbers or CVV stored anywhere (checked: the database has no such columns).

**What you still need to configure:**
1. A PayFast merchant account (https://gopayfast.com) with **card payments (Visa / Mastercard) enabled**. PayFast decides
   which instruments its page shows for your Merchant ID.
2. On Cloudflare: **Workers & Pages → zeekaboo-final → Settings → Variables and Secrets** → add the **secrets**
   `PAYFAST_MERCHANT_ID` and `PAYFAST_SECURED_KEY`. `PAYFAST_MODE` is `sandbox` in `wrangler.jsonc`; change it to `live`
   after PayFast approves you and a sandbox test works.
3. Give PayFast these URLs if they ask: return `https://zeekaboo.com/pay/payfast/return`, IPN `https://zeekaboo.com/pay/payfast/ipn`.
4. For Bank transfer: enter your account details in **Admin → Settings → Payments**.

Live PayFast payments were **not** tested: no merchant credentials were available. The flow was tested against a local
stand-in that signs its replies the way PayFast documents.

## 5. Product images

No product photos were added. Your products are your own stock, and I had no photos of them; any picture from the internet
would either be someone else's copyrighted photo or might not match what you actually sell, which you asked to avoid. The
products keep their Zeekaboo cartoon drawings until you add photos:

**Admin → Products → open a product → Photos → Upload** (up to 8 per product; the first one is used on the cards).
Square photos on a white background look best; the site resizes them, converts them to WebP and stores them in your R2 bucket.
Cards, the product page, the cart and checkout then show the photo automatically.

## 6. Testing report

Tested on the Cloudflare Workers runtime (`wrangler dev`) with PostgreSQL, a local stand-in for PayFast and a local mail
catcher; desktop 1366 px, laptop 1024 px, tablet 820 px, phones 390 px and 320 px.

| Suite | Result |
|---|---|
| Existing end-to-end checks (orders, stock, coupons, PayFast flow, bank proof, admin, security, emails) | **98 / 98 passed** |
| Existing layout checks | 57 / 72 passed; the 15 others are the 3 checks that describe the *old* design (dark top bar, 3 payment cards, old payment texts) × 5 screen sizes – changed on purpose |
| New checks: top bar, header order, menu (every link opened, counts compared with the database), 12 filter combinations compared with the database, reload keeps filters, all sorts, chips, clear, price error, old links, search, every category page, cards, footer (every link opened), social icons, newsletter (invalid / valid / duplicate / CSRF / spam field), admin subscribers + CSV, numbers section on/off and its checks, no sideways scrolling at 5 sizes, phone filter panel and menu | **112 / 112 passed** |
| Payments with PayFast configured: 5 choices, no card fields, debit card paid, transaction saved, duplicate notification processed once, credit card cancelled → failed → retry → paid, PayFast wallet, forged message refused, COD, bank, unknown choice refused, no card columns in the database | **21 / 21 passed** |
| Payments without PayFast keys (like your live site now): card / PayFast choices greyed out, COD selected, server refuses a card order even if the page is tampered with | **7 / 7 passed** |
| JavaScript errors on any page | none |

**Not tested (needs your accounts):** your live site and Neon database, real PayFast (sandbox or live), real email
sending, the TikTok / YouTube links (you haven't added them), your ISP. After uploading, check on zeekaboo.com:
`/healthz` shows `{"ok":true}`, the menu opens, a category filter works, a COD test order appears in Admin → Orders,
and the newsletter form says "Thank you".
