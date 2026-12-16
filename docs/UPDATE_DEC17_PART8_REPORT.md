# Zeekaboo – update part 8 (16–17 Dec 2026)

This round covers the category menu arrows, Shop by age, Zeekaboo delivers, the customer reviews, the toy videos and Zeekaboo in numbers.

**Starting point:** your `Zeekaboo-Update-Dec16-Part7.zip`. I checked it file by file against my Part 7 copy and they are identical. Everything from Part 7 is kept.

**Testing note:** I tested only on a local copy, using Cloudflare's Workers runtime (`wrangler dev`), a fresh PostgreSQL test database and the Chromium browser. I did **not** touch or test the live site https://zeekaboo.com. No database tables, data, secrets, payment settings or Cloudflare settings were changed.

**Reference screenshots:** 5 images arrived with this request:

1. the category menu without arrows
2. the category menu with arrows
3. Zeekaboo delivers
4. the empty reviews section
5. Zeekaboo in numbers

The reference images for Shop by age and for the video section were **not** in the upload. Those two sections follow the existing Zeekaboo style.

---

## 1. Category menu under the header: arrows and scrolling at every screen size

**Before:** on laptops, desktops and widescreens all 9 categories fitted in one row. The code then hid the arrows and stopped the scrolling (your first screenshot).

**Now:**
- **Arrows everywhere.** The menu is a loop, so the ← → arrows show and work at every width, from small phones (320 px) to widescreens (1920 px+). They never switch off: after the last category the first one comes round again.
- **Arrow movement.** → moves the row forward, so the first category that was cut off on the right starts the row. ← moves back. ← right after → returns exactly to where you were.
- **No cut-off on the left.** The row always stops at the start of a whole category (scroll snapping), so a category is never cut off on the left. On the right edge a soft fade shows there is more.
- **Automatic scrolling.** It moves one category every 2.6 seconds, smoothly. It waits:
  - while the mouse rests on the menu
  - for 5 seconds after any arrow click, swipe, wheel or keyboard use
  - always, for visitors whose device asks for less motion
- **Mouse wheel:** moves one category per notch.
- **Trackpad and touch:** sideways trackpad swipes and finger swipes scroll the row directly.
- **Copies of the categories.** To make the loop, the categories are repeated. The copies are hidden from screen readers and from the Tab key, so keyboard users go through the 9 real links only once.
- **Your place is kept.** After you open a category, the menu stays where it was, and the open category is highlighted.
- **Layout:** the arrows line up with the header's Menu button, are vertically centred, and there is no sideways page scrolling at any width.

## 2. Shop by age: compact cards

The cards were tall boxes (a large coloured picture area with the text underneath). Each card is now compact:
- a small coloured tile (the age, or a toy photo for that age when the shop has one)
- the name, the years and "Shop now"

| Screen | Layout | Card height |
|---|---|---|
| Desktop and laptop | 4 cards in one row | about 104 px (was about 330 px) |
| Tablet | 2 × 2 | — |
| Phone | 2 × 2, with the tile on top and the text centred | about 170 px |

All 4 cards are always the same size, and nothing is cut off or off-screen.

## 3. Zeekaboo delivers: duplicate removed

The big heading used to say "Free delivery on orders over Rs 5,000", and the first block said the same again.

- The heading is now **"Toys delivered to your door"**.
- "Free delivery over Rs 5,000 – All over Pakistan" appears **once**, in the first block. "Karachi in 1–2 days – Other cities in 3–5 working days" is in the second block.
- No new delivery information was added.

## 4. Customer reviews: "What our customers say"

- **Heading:** "Customer reviews" / **"What our customers say"**.
- **10 sample reviews in a slider.** Each card shows:
  - star rating, date, title, review text
  - customer name and city
  - a real toy from your shop (its name, its photo when it has one, and a link to it)
- **Clearly marked as samples:**
  - every card has a **"Sample review"** label
  - a note under the heading says they are samples, not from real customers
  - there is no "verified purchase" tick and no average rating
  - nothing is saved in the database
- **Real reviews take over automatically.** As soon as you publish one real review in Admin → Customers → Reviews, the samples disappear and only real reviews are shown. To remove the samples earlier, set `sampleReviews: false` in `public/assets/js/site-config.js`.
- **Slider:**
  - it slides by itself, one card every 5 seconds
  - ← → arrows go round (→ on the last card goes back to the first)
  - swipe on phones
  - it pauses on mouse hover, keyboard use and after a swipe
  - all cards are the same size and never overlap
- The "Write a review" form is unchanged.

## 5. Toy videos: "Watch & discover"

**What was there:** this section only appeared when you had added videos in Admin → Settings → Videos. There are none, so the section was hidden.

**The new default clips:** 8 short **animated toy clips made for Zeekaboo** (6 seconds each, no sound), stored with the website in `public/assets/videos/`:

1. Building blocks
2. Toy cars
3. Learning ABC and 123
4. Soft toys (teddy)
5. Puzzles
6. Arts and crafts (crayons)
7. Toy train
8. Pretend play (tea party)

I made them myself instead of using videos from other channels. Embedding other brands' YouTube videos on your shop could advertise their products and may not be allowed, and I cannot download licensed stock footage from here.

**Your own videos replace them.** When you add your own videos (YouTube links or .mp4 links) in **Admin → Settings → Videos**, those are shown instead of the default clips.

**How the section works:**
- tall 9:16 cards, each with a picture (thumbnail), a play button and a title
- 5 cards across on desktop, 3 on tablets, about 1½ on phones
- the row slides by itself, one card every 4 seconds; it stops on mouse hover, after a swipe or arrow click, and **while a video is playing**
- ← → arrows go round; phones can swipe
- a video plays **only when tapped**, and only one at a time; nothing plays by itself
- **Light on speed:**
  - only the pictures load with the page, and only when the section comes near the screen
  - a video file loads only when tapped
  - each clip is 50–125 KB
  - browsers keep the files for 7 days

## 6. Zeekaboo in numbers: statistics only

The "8 Toy categories – From baby toys to ride-ons" card is removed; no categories are shown in this section any more. The four statistic cards are now:

| Figure | Title | Text |
|---|---|---|
| 16 | Products | Toys, games and gifts in our shop. *(live count from your database)* |
| 4 | Age groups | Toys for 0–2, 3–5, 6–8 and 9+ years. *(your shop's real age groups)* |
| Nationwide | Delivery across Pakistan | To your door, anywhere in Pakistan. |
| Secure | Secure checkout | Simple, safe ordering. |

There is no "customer satisfaction" figure and no customer count, because the shop has no real data for them yet. If you have confirmed figures, Admin → Settings → "Numbers section" can still show your own two figures instead of the first two (this setting already existed).

## 7–9. Home page layout and responsiveness

- **Section order:** Hero → … → Shop by age → … → Zeekaboo delivers → … → Reviews → Videos → … → Zeekaboo in numbers → footer.
- No duplicate sections. Sections join without gaps or overlaps.
- **Checked at these widths:**
  - category menu: 320 / 360 / 390 / 430 / 768 / 820 / 1024 / 1280 / 1366 / 1440 / 1600 / 1920 px
  - home sections: 320 / 390 / 768 / 1024 / 1366 / 1920 px
- No other pages were changed.

---

## Files modified / added

| File | What changed |
|---|---|
| `public/assets/js/store/components/category-menu.js` | Rewritten arrows + scrolling: loop, arrows always on, snap to whole categories, auto scroll, mouse wheel, touch, keeps position |
| `public/assets/js/store/sections/home/promos.js` | Delivers heading no longer repeats free delivery |
| `public/assets/js/store/sections/home/reviews.js` | 10 clearly marked sample reviews while no real review is published; new heading; arrows go round; autoscroll fix |
| `public/assets/js/store/sections/home/videos.js` | Default toy clips, new heading "Watch & discover", automatic sliding, arrows go round, plays only on tap |
| `public/assets/js/store/sections/home/stats.js` | "Toy categories" card replaced by "Age groups" |
| `public/assets/js/site-config.js` | `sampleReviews: true` and the `defaultVideos` list (both explained in comments) |
| `public/assets/css/store/premium.css` | New block at the end ("17 Dec (part 8)"): category menu loop, compact Shop by age cards, sample review label |
| `public/_headers` | Browser caching for `/assets/videos/*` (7 days) |
| **NEW** `public/assets/videos/*.mp4` + `*.jpg` (16 files) | The 8 toy clips and their pictures |
| **NEW** `tools/make-toy-videos.py` | The script that draws the clips (only needed to remake them; not used by the website) |
| `public/index.html`, `public/pages/*.html` (24), `public/admin/*.html` (15) | Regenerated by `tools/pages.js` (new version tags only); no hand edits |
| `README.md` | Link to this report |
| **NEW** `docs/UPDATE_DEC17_PART8_REPORT.md` | This report |

---

## Testing (local only)

| Test suite | Result |
|---|---|
| **New – part 8** (`new18.py`) | **110 / 110 passed** |
| Part 7 checks (`new17.py`) | 68 / 68 passed |
| Part 6 checks (`new16.py`) | 70 / 70 passed |
| Part 5 checks (`new15.py`) | 71 / 71 passed |
| Part 4 checks (`new14.py`) | 87 / 87 passed |
| Part 1–3 checks (`new13.py`) | 82 / 82 passed |
| Orders, payments (mock), emails (mock), admin (`flows13.py`) | 98 / 98 passed |
| Without payment / email keys (`nokeys13.py`) | 5 / 5 passed |
| API tests (incident fix) | 42 / 42 passed |
| Cache unit tests | 7 / 7 passed |
| `npm run check` | passed |
| `wrangler deploy --dry-run` | passed – build ran, 35 pages written |

Some older checks were updated only where this round intentionally changes the result:
- the reviews heading is now "What our customers say"
- with no real reviews, the 10 labelled samples are shown
- the default videos are shown while no Admin videos are added
- "Age groups" replaces "Toy categories"
- the category menu loops, so a test now clicks the copy of a category the visitor can see

What the new part-8 suite checks:

- **Category menu at 12 widths (320–1920 px):**
  - both arrows visible and active, row scrolls, starts on a whole category, lined up with the header, no overflow
  - → forward and ← back
  - 14 → clicks in a row keep working
  - automatic scrolling moves (1920 / 1366 / 390)
  - mouse wheel moves it; mouse resting holds it still
  - clicking a category opens it and marks it
  - finger swipe on a phone scrolls it
  - nothing moves by itself for visitors who ask for less motion
- **Shop by age at 6 widths:** 4 equal compact cards, the right number per row, nothing cut off.
- **Delivers at 6 widths:** "Free delivery" appears once, and both blocks are present.
- **Reviews:**
  - at 6 widths: 10 sample cards, each labelled, no verified tick or average, equal size, no overlap
  - auto slide, arrows, going round at the end
  - **one real published review → all samples gone**
- **Videos:**
  - at 6 widths: 8 clips, same 9:16 size, lazy pictures, nothing loaded before a tap
  - auto slide, arrows
  - a tap plays the clip (checked that it really plays); the row stays still while it plays; a second tap stops the first video
  - all 16 files are served
  - your own Admin videos replace the defaults (earlier suite)
- **Numbers at 6 widths:** exactly 16 Products · 4 Age groups · Nationwide · Secure, no category names, equal heights.
- **Whole page:** section order, no duplicates, no gaps or overlaps, no broken images, 12 main addresses answer 200, no script errors.

**Not tested:**
- the live site
- real devices (Safari on iPhone etc.; I used Chromium with phone screen sizes)
- how real product photos look in the age tiles and review cards (the test database has no product photos, so the coloured age tiles and the quote panel were shown)

---

## How to put this live (GitHub → Cloudflare)

1. Unzip `Zeekaboo-Update-Dec17-Part8.zip` and copy everything inside `zeekaboo-final/` into your local copy of `Zeekaboo-official/zeekaboo-final`, replacing files. The new folder `public/assets/videos/` must be included.
2. Commit and push:
   ```bash
   git add -A
   git commit -m "Part 8: category menu arrows everywhere, compact Shop by age, delivers, sample reviews, toy videos, numbers"
   git push
   ```
3. Cloudflare Workers Builds deploys by itself. The build log shows `Wrote 35 pages.` and then the upload. The upload now also has the 16 new video files.
4. Then check:
   - open https://zeekaboo.com/healthz; it should say `"ok": true`
   - open the home page and press Ctrl + Shift + R once
   - check the category arrows, Shop by age, the reviews and the videos

**If something looks wrong:** Cloudflare → Workers & Pages → `zeekaboo-final` → Deployments → **Rollback** to the previous version, then send me a screenshot.

**Later:**
- Publish real reviews in Admin → Customers → Reviews; the samples disappear by themselves.
- Add your own toy videos in Admin → Settings → Videos (one per line: `Title | link | picture link`); they replace the default clips.
