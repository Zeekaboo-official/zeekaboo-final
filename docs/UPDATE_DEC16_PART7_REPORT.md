# Zeekaboo – update of 16 Dec 2026, part 7

Home page clean-up, header and category menu, one logo loader, speed.

This update starts from `Zeekaboo-Fix-Dec16.zip`, which is the version with the 16 Dec incident fix. Everything from that fix is kept.

**Testing note:** all tests below were run on a local copy with Cloudflare's Workers runtime (`wrangler dev`), a fresh PostgreSQL test database and Chromium. The live site https://zeekaboo.com was **not** touched or tested. Nothing in your database, Hyperdrive or Cloudflare settings was changed.

---

## 1. What changed (by request)

### 1. Hero slider: exactly 3 slides

The slides are, in order:

1. **Coming soon – "New toys are on the way"**, unchanged.
2. **"Free delivery across Pakistan"**, unchanged. It still uses your real free-delivery limit from Settings.
3. **"Everything kids love!"**, the first active banner from **Admin → Banners**. It is shown in the same design (dark teal colour, label, button and mascot picture) as slides 1 and 2.

**Removed from the slider:**

- "Toys for every age"
- "Special offers / Up to …% off"
- "Birthday gifts"
- the "Gulshan-e-Iqbal, Karachi" visit-store slide
- any other admin banners after the first

How it works:

- Autoplay: about 6 s per slide. It pauses while the mouse is on the slider or a finger is touching it.
- Arrows, dots and swipe all work.
- The slider is responsive from 320 px up to widescreen.

> **Note:** slide 3 is the first *active* banner in Admin → Banners. If you deactivate the "Everything kids love!" banner, the next active banner takes its place. If no banner is active, the slider shows 2 slides.
>
> The number of admin banners shown is set in `site-config.js` (`heroAdminSlides: 1`).

### 2. "Trending now – What families are buying" removed

- The section is removed from the home page.
- The server no longer runs its database query.
- `/api/home` still returns `trending: []`, so older cached pages do not break.

### 3. "Zeekaboo delivers" fixed

The section shows only the two delivery blocks:

- **Free delivery over Rs 5,000 – All over Pakistan**
- **Karachi in 1–2 days – Other cities in 3–5 working days**

Both blocks always have the same width and height, and their icons are centred in matching squares.

| Screen | Layout |
|---|---|
| Desktop | heading left, the two blocks side by side on the right |
| Tablet | heading on top, blocks side by side |
| Phone | blocks stacked |

The two payment items that used to be in this strip (cash on delivery and online payment) were removed, so the section has no extra content.

### 4. "Zeekaboo in numbers": exactly 4 equal blocks

| Number | Title | Text |
|---|---|---|
| 16 | Products | Toys, games and gifts in our shop. |
| 8 | Toy categories | From baby toys to ride-ons. |
| Nationwide | Delivery across Pakistan | To your door, anywhere in Pakistan. |
| Secure | Secure checkout | Simple, safe ordering. |

- **16** and **8** are live counts from your database. They change by themselves when you add products or categories, and today they show 16 and 8.
- Each block has a small icon.
- On every screen the blocks in one row have equal heights. The layout is 4 across on desktop and 2 × 2 on tablets and phones.
- "Nationwide" no longer breaks into "Nationwid e".

### 5. Category menu and header

- The location (pin / "Visit our store") icon is **removed** from the header.
- The category menu now uses exactly the same width and side margins as the header, so its left edge lines up with the Menu button at every width.
- When all categories fit (laptop, desktop, widescreen), they show without arrows. When they don't fit (phone, tablet, small laptop), the ← → arrows appear and work, and auto-scroll still runs.
- The header stays on one row down to 304 px wide (logo and buttons shrink slightly on very small phones).
- There is no sideways scrolling at any width.

### 6. Responsive fixes found in your screenshots

| Problem | Fix |
|---|---|
| Small phones: "Add to cart" wrapped to two lines | Now always one line (320–480 px), with slightly smaller text and tighter grid gaps |
| "Nationwid e" broke in the numbers section | Big words never break |
| Header icons wrapped at about 304 px | Fixed |
| Category pills not lined up with the header on desktop | Fixed |
| Side margins grew too wide on large screens | Capped at 40 px |

### 7–8. One loader, always with the logo

**Before**, three things could cause the problems you saw:

- the logo loader could hide early, after which "Loading…" text appeared inside the page (a second loader);
- the shop page showed its own "Loading…" text as well;
- the logo was a separate image file, so on a slow connection the loader sometimes appeared with no logo.

**Now:**

- There is only **one** loading indicator: the Zeekaboo logo loader. All "Loading…" texts are removed.
- The loader stays until the page content is drawn, then fades out.
- The logo is **built into the loader itself** (inline SVG), so it is always there with no extra download. It is always centred, with correct proportions (953 × 250), and its width is `min(240px, 62% of the screen)`.
- On fast page changes the loader does not flash.
- An 8-second safety timeout still hides it if something goes wrong.
- While the shop grid fetches toys, it shows grey placeholder cards ("skeletons") instead of text.

### 9. Speed

**Version tags on CSS and JS files.** Every CSS and JS link now ends with `?v=<fingerprint of the file>`. Because of this, browsers may keep these files for one year (`_headers`). When a file changes, its fingerprint changes, so visitors get the new file right away.

| File type | How long browsers keep it |
|---|---|
| CSS / JS | 1 year (safe because of the version tags) |
| Fonts | 30 days |
| Images / icons | 1 day, with background refresh for 7 days |

**Other changes:**

- The two fonts are **preloaded**, so text appears in the right font sooner.
- **Automatic page rebuild on deploy.** `wrangler.jsonc` now has `"build": { "command": "node tools/pages.js" }`, so Cloudflare rebuilds the page files with fresh version tags on every deployment. You don't need to change anything in Workers Builds.
- One database query less on every home page load (the trending query).
- The logo loader no longer needs to download a separate image.

### 10. Whole-site check

All earlier test suites were re-run, see section 3: orders, payment flow (mock), emails (mock), admin, coupons, clean URLs, SEO, footer, reviews and accessibility contrast. A few old test expectations were updated only where this update intentionally changes the result (3 slides instead of 6+, trending removed, logo now inline).

---

## 2. Files modified / added

| File | Why |
|---|---|
| `public/assets/js/site-config.js` | Hero = 2 designed slides + 1 admin banner (`heroAdminSlides: 1`); `trending` removed from `homeSections`; "Visit our store" location button removed from the header |
| `public/assets/js/store/sections/home/hero.js` | Shows only the first active admin banner, in the matching dark design (label + picture) |
| `public/assets/js/store/sections/home/promos.js` | "Zeekaboo delivers" shows only the 2 delivery blocks; icons in matching squares |
| `public/assets/js/store/sections/home/stats.js` | Exactly the 4 requested blocks and texts; icons added |
| `public/assets/js/store/components/category-menu.js` | Correct "do all categories fit?" check, so arrows show only when needed |
| `public/assets/js/store/loader.js` | Single loader; logo built in; guard against a second loader |
| `public/assets/js/store/layout.js` | Loader no longer hidden before the content is drawn |
| `public/assets/js/store/navigation.js` | "Loading…" text removed |
| `public/assets/js/site.js` | "Loading…" text removed from the starting page markup |
| `public/assets/js/store/pages/shop.js` | Placeholder cards instead of "Loading…" text |
| `public/assets/css/store/premium.css` | Styles for loader, hero slide 3, delivery strip, numbers, category menu alignment, tiny-phone header, small-phone product cards |
| `public/assets/css/store/theme.css` | Side margin capped at 40 px, so header and menu line up on wide screens |
| `backend/controllers/store.controller.js` | Trending database query skipped (empty list still returned) |
| `tools/pages.config.json` | Logo script loaded before the loader |
| `tools/pages.js` | Adds `?v=` version tags and font preloads to every page |
| `public/_headers` | Long browser caching for versioned CSS/JS, fonts and images |
| `wrangler.jsonc` | Build command so pages are regenerated on every deploy |
| `public/index.html`, `public/pages/*.html` (24), `public/admin/*.html` (15) | Regenerated by `tools/pages.js` (version tags, font preload, script order); no hand edits |
| `README.md` | Link to this report |
| **NEW** `docs/UPDATE_DEC16_PART7_REPORT.md` | This report |

No database tables, data, migrations, secrets or payment settings were changed.

---

## 3. Testing (local only)

| Test suite | Result |
|---|---|
| **New – part 7** (hero, trending, delivery, numbers, header/menu at 11 widths, loader, small-phone cards, version tags, caching) | **68 / 68 passed** |
| Orders, payments, emails, admin (flows13) | 98 / 98 passed |
| Part 1–3 checks (new13) | 82 / 82 passed |
| Part 4 checks (new14) | 87 / 87 passed |
| Part 5 checks (new15) | 71 / 71 passed |
| Part 6 checks (new16) | 61 / 61 passed |
| Without payment / email keys (nokeys13) | 5 / 5 passed |
| API tests (incident fix) | 42 / 42 passed |
| Cache unit tests | 7 / 7 passed |
| `npm run check` | passed |
| `wrangler deploy --dry-run` | passed: build ran, 35 pages written, bundle 2833 KiB (623 KiB gzip) |

**Details of the new part-7 checks:**

- **Hero.** At 1920 / 1366 / 1024 / 768 / 390 / 320 px: exactly 3 slides with the right titles, none of the removed slides, same height, nothing cut off, 3 dots. Autoplay goes 1 → 2 → 3 → 1, and the arrows move forward and back.
- **Delivery and numbers.** At 1366 / 1024 / 768 / 390 / 320 px: delivery has 2 equal blocks; numbers has the exact 4 texts, numbers on one line, equal heights per row, nothing off-screen.
- **Header and category menu.** At 1920 … 304 px (11 widths): header on one row, no location icon, menu lined up with the header, no sideways scrolling.
- **Loader.** On a slow page (phone and desktop): one loader, logo inline, centred, correct proportions; it stays until the toys appear; never a second loader or "Loading…" text. On 5 fast page changes the loader did not flash.
- **Product cards.** At 430 / 390 / 360 / 320 px: "Add to cart" on one line.
- **No script errors.**

Screenshots of the hero, delivery, numbers and header were also checked by eye at desktop and phone sizes.

**Not tested:** the live site, real PayFast or real email (mock servers were used), and real devices such as Safari on iPhone (Chromium was used with phone screen sizes).

---

## 4. How to put this live (GitHub → Cloudflare)

1. Unzip `Zeekaboo-Update-Dec16-Part7.zip`. Its contents are in the folder `zeekaboo-final/`.
2. Copy everything from that folder into your local copy of the GitHub repo `Zeekaboo-official/zeekaboo-final`, replacing files.

   Do **not** copy a `.dev.vars` file; none is included.
3. Commit and push:
   ```bash
   git add -A
   git commit -m "Part 7: 3 hero slides, remove trending, delivery + numbers, header/menu, single logo loader, caching"
   git push
   ```
4. Cloudflare Workers Builds deploys automatically. In the build log you should see:
   ```
   [custom build] Running: node tools/pages.js
   [custom build] Wrote 35 pages.
   ```
   Then the usual upload / deploy lines.
5. After it finishes:
   - open https://zeekaboo.com/healthz; it should say `"ok": true`;
   - open the home page and hard-refresh once (Ctrl + Shift + R) to check the 3 slides, the sections and the loader.

**If something looks wrong:** in Cloudflare → Workers & Pages → `zeekaboo-final` → Deployments, use **Rollback** to the previous deployment. Then send me the build log or a screenshot.

**About caching:** browsers keep CSS and JS for a year *only* under a new version tag. The first visit after this deploy fetches the new files; after that, pages load faster.
