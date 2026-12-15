# Zeekaboo – Website update, part 2 (15 December 2026)

Look and feel, readability, duplicate content, WhatsApp, home page, product page, Contact page and other pages.
Built on top of part 1 (`docs/UPDATE_DEC15_REPORT.md`). Same project, same folders, no new packages.

---

## 1. What was done

| Request | Result |
|---|---|
| **Real product images** | **Not added.** I cannot download pictures from the internet here, and photos of your own stock are only with you; pictures of other people's products would be copyrighted and would not match what you sell. Everything is ready for your photos: **Admin → Products → (product) → Photos** (up to 8, the first is used on cards). They then appear on cards, the product gallery (with thumbnails), related toys, search, cart and checkout. The hero banner takes a photo too: **Admin → Settings → Home page slides → Image**. Until then the Zeekaboo drawings are used. |
| **Readable text / dark backgrounds** | Every page was checked automatically at 5 screen sizes: every piece of text now meets the WCAG AA contrast level (4.5 : 1, or 3 : 1 for large text). Causes fixed: white text on light pink, teal and lavender (buttons, badges, age tiles, stickers, cart count, step numbers, active category chip, the pink WhatsApp band) and light-grey / gold small text. Fix: darker shades of the same logo colours (`--pink-deep`, `--teal-deep`, `--lav-deep`, `--gold-deep` in `theme.css`), not new colours. |
| **Premium look** | Product cards: white card with a soft shadow, picture in a rounded frame, one consistent dark-purple "Add to cart" button (was a different colour on every card). Section patterns made fainter; the floating stars/rings now appear only in the hero banner. "Why shop with us" row shown as cards. Same logo, fonts and colours. |
| **Hero banner** | Slider, auto-play, arrows, dots, swipe and mobile layout kept. Sticker text now readable; uploaded slide photos get rounded corners and a soft shadow. A realistic hero needs your own banner photo (see above). |
| **Duplicate content** | Same toys appeared in both "Top picks" and "New arrivals" → each toy is now shown once on the home page. The pink "Be first to see new toys / Join on WhatsApp" band repeated the newsletter right below it → merged into one row (newsletter + "Prefer WhatsApp? Join on WhatsApp" link). The address repeated in the copyright line → removed (it is in the footer's contact list). "Everything kids love" was used 3 times (hero, category section, footer) → category text changed. "Visit our store" was both a hero slide and a section title → section renamed "Come and visit us". |
| **Wording** | "New toys arrive every week" (a promise not backed by data) → "The latest toys and games added to our shop". Section buttons now say where they go ("See all top picks", "See all new arrivals", "See all offers"). Contact page has a proper introduction. |
| **WhatsApp buttons** | The links themselves were technically correct; the real problem is the **number**: your settings still have **923001234567**, the example number from the setup data, so every WhatsApp button opens a chat with a number that is not yours. I did not change it (I don't know your number). Enter yours in **Admin → Settings → WhatsApp number**; the admin page now shows a red warning while the example number is there. Also improved: product page "Order on WhatsApp" message now has the product name, price, quantity (follows the − / + buttons), total and a working product link; sold-out products say "Ask on WhatsApp when it is back". Cart, footer, menu, contact page and floating button all use the same number. |
| **Home page** | Order: hero → why shop with us → shop by age → shop by category → Top picks → **Special offers** (new) → New arrivals → **Best sellers** (new) → numbers section (if switched on) → Come and visit us → newsletter. Special offers shows only toys with a real lower price; Best sellers only toys with real sales. Both appear only when they can fill a full row of 4, so there are no half-empty rows. No promotional banner was added (the hero slides already do that; adding another would repeat them). |
| **Product page** | Breadcrumb; category label; bigger picture with thumbnails; price + old price + % off + "You save"; stock; description; quantity, Add to cart, Buy now; "Order on WhatsApp"; a details table (Age, Category, Availability – only real data, nothing invented); delivery and payment facts with icons; "You may also like" now always shows 4 toys (same category first, then top picks). |
| **Contact Us** | Heading and introduction; cards for Call us, WhatsApp, Email and Visit our store (address, hours, Get directions) – all from Admin → Settings, nothing invented; **working "Send us a message" form** (full name, email, phone, subject, message) with checks in the browser and on the server, clear messages, spam-bot trap, 5 messages per hour per connection. Messages are saved and shown in **Admin → Customers → Messages** (mark answered / delete). If order emails (SMTP) are set up, the shop also gets an email for each message. No map was embedded: "Get directions" opens Google Maps with your saved address. |
| **Other pages** | About, Shipping, Returns, Privacy, Terms: title and text in one white card with a breadcrumb, on the same light background. Checkout, login, register, account, tracking checked for readability and layout at all sizes. |
| **Footer** | Newsletter + WhatsApp link in one row; 4 columns; bottom line with copyright and the ways to pay that are really available now (Cash on Delivery; Visa, Mastercard, JazzCash, Easypaisa only once PayFast is connected; Bank transfer only when bank details are entered). |
| **Mobile** | Checked at 1366, 1024, 820, 390 and 320 px: no sideways scrolling, nothing cut off, all text readable. "Why shop with us" is 2 × 2 on phones; product page buttons stack. |

## 2. Files

### A. Modified
| File | Change | Affects |
|---|---|---|
| `public/assets/css/store/theme.css` | Darker shades of the brand colours for text on colour | Readability everywhere |
| `public/assets/css/store/base.css` | Pink / teal buttons use the darker shades; floating shapes only in the hero; fainter pattern | All pages |
| `public/assets/css/store/products.css` | New card style, one-colour Add to cart, product page layout, details table, count badge | Cards, listings, product page |
| `public/assets/css/store/pages.css` | Information pages card; Contact page layout | About, Shipping, Returns, Privacy, Terms, Contact |
| `public/assets/css/store/footer.css` | WhatsApp link under newsletter, payment list, readable gold tagline | Footer |
| `public/assets/css/store/home.css` | "Why shop with us" cards, hero photo frame | Home |
| `public/assets/css/store/header.css` | Cart count colour | Header |
| `public/assets/css/store/checkout.css`, `cart.css`, `order.css` | Readable step numbers and small grey text | Checkout, cart, order |
| `public/assets/css/store/responsive.css` | "Why shop with us" 2 × 2 on phones | Mobile |
| `public/assets/js/store/pages/home.js` | Each toy once; Special offers + Best sellers data | Home |
| `public/assets/js/store/sections/home/top-picks.js`, `new-arrivals.js`, `shop-by-category.js`, `visit-store.js` | Texts, button links | Home |
| `public/assets/js/store/sections/home/shop-by-age.js`, `hero.js` | Readable tile and sticker colours | Home |
| `public/assets/js/store/pages/product.js` | New product page layout, WhatsApp order message | Product page |
| `public/assets/js/store/pages/content-page.js` | Contact page (cards + form); information pages card | Contact, info pages |
| `public/assets/js/store/components/footer.js` | WhatsApp band merged into newsletter row, payment list, copyright line | Footer |
| `public/assets/js/store/layout.js` | Pink WhatsApp band no longer added | All pages |
| `public/assets/js/store/components/category-menu.js`, `menu-drawer.js`, `product-card.js` | Readable active chip, age colours, badges | Header, menu, cards |
| `public/assets/js/store/core.js` | Form field errors passed to the page | Contact form |
| `public/assets/js/site-config.js` | Home section order; WhatsApp link text | Home, footer |
| `public/assets/js/admin/views/customers.js` | **Messages** tab | Admin |
| `public/assets/js/admin/views/settings.js` | Warning when the WhatsApp number is the example number | Admin |
| `backend/controllers/store.controller.js` | `POST /api/contact`; 4 related toys | Contact, product page |
| `backend/routes/store.routes.js`, `backend/middleware/rate-limit.js` | Contact route and limit | Contact |
| `backend/controllers/admin/customers.controller.js`, `backend/routes/admin.routes.js` | Messages list / status / delete | Admin |
| `backend/middleware/errors.js` | Sends which form fields are wrong | Contact form |
| `database/schema.sql`, `database/setup.sql` | Include migration 004 | New installs |
| `tools/pages.config.json`, `public/index.html` | Load the two new home sections | Home |

### B. New
| File | Purpose |
|---|---|
| `backend/services/contact.js` | Saves contact messages, emails the shop, lists them for the admin |
| `database/migrations/004_contact_messages.sql` | Creates the `contact_messages` table (only adds a table) – **run once in Neon** |
| `public/assets/js/store/sections/home/special-offers.js` | Special offers row |
| `public/assets/js/store/sections/home/best-sellers.js` | Best sellers row |
| `docs/UPDATE_DEC15_PART2_REPORT.md` | This report |

### C. Removed
None. (The pink WhatsApp band's code is still there – `Z.ui.whatsappBand` – it is just not placed on pages.)

### D. Not changed
Logo, fonts, product data and prices, categories, cart, checkout and payment code (PayFast), orders, accounts, admin (except the two views above), Cloudflare settings (`wrangler.jsonc`), `package.json`.

## 3. Updating GitHub
1. **Neon → SQL Editor**, run `database/migrations/004_contact_messages.sql`, then:
   `INSERT INTO schema_migrations(name) VALUES ('004_contact_messages.sql') ON CONFLICT DO NOTHING;`
   (If you have not run part 1's `003_newsletter.sql` yet, run that first.) Until it is run, the contact form politely asks
   people to call or WhatsApp, and the rest of the site works normally.
2. Upload the ZIP's `backend`, `database`, `docs`, `public` and `tools` folders to `Zeekaboo-official/zeekaboo-final`
   (Add file → Upload files; `public` on its own because of GitHub's 100-file limit), or use Git as in part 1's guide.
   Cloudflare rebuilds the site after the commit.
3. **Admin → Settings:** enter your real WhatsApp number.
4. **Admin → Products:** upload product photos; **Admin → Settings → Home page slides:** add banner photos if you have them.

No new packages, no new environment variables, no build command to run. Contact emails use the existing SMTP settings
(optional). Never upload `.env` or `.dev.vars`.

## 4. Testing
Tested locally on the Cloudflare Workers runtime with PostgreSQL, a mail catcher and a PayFast stand-in.

| Suite | Result |
|---|---|
| Existing end-to-end (orders, stock, coupons, payments, admin, security, emails) | **98 / 98** |
| Part 1 features (menu, filters, footer, newsletter, numbers section, responsive) | **112 / 112** |
| Payments (5 options, PayFast paid / cancelled / retry, forged message, COD, bank) | **21 / 21** |
| Part 2: readability on 19 pages × 5 sizes, no sideways scrolling, nothing cut off; home without repeats, offers row rules; WhatsApp numbers and messages (product, quantity, sold-out, cart), product link opens; product page parts; Buy now; contact page details, browser and server checks, CSRF, saved message, email to shop, spam trap, rate limit, admin messages (answer, filter, delete, login needed); behaviour before migration 004; information pages; no JavaScript errors | **56 / 56** |

**Not tested:** your live site, your Neon database, real email sending, real PayFast, your real WhatsApp number (not known), and how your own product photos will look.
