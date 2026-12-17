# Incident report – "Something went wrong" on the home page (16 December 2026)

This report was written from the Cloudflare log file you sent (`logs-2026-12-16T07_19_30.856Z.json`), together with the project code (part 6) and tests run on Cloudflare's local Workers runtime.

I did not have access to your Cloudflare account, your Neon database or the live site. Everything below comes from the log file and the code.

---

## 1. Short answer

**What customers saw:** the home page showed

> **Something went wrong**
> Something went wrong. Please try again.

**Whose fault:** a **backend bug in my part 4 update** (the speed-up cache for the home page). It is not your database, your settings, your passwords or Cloudflare.

**What happened:**

1. At **07:12:25** (12:12 Karachi time) one visitor opened the home page and left (or reloaded) before it finished loading. Cloudflare marked that request **`canceled`**.
2. That visitor's request was in the middle of loading the home page toy lists, and other visitors were waiting for the same loading step.
3. When Cloudflare stopped the cancelled request, that shared loading step was **broken permanently** inside that Worker instance.
4. From then on, **every** call to `GET /api/home` failed within 1–4 ms with status **500**. That is 23 failures in the log, from 07:12:25 to the end of the log at 07:15:14.
5. The home page script received the 500, and the page showed "Something went wrong".

**What kept working:** all other pages (All toys, categories, product pages, contact). The log shows them answering **200**: `/api/products`, `/category/…`, `/product/…`, `/api/pages/contact`. The database was reachable the whole time.

**It is fixed in this update.** The failure can no longer get stuck, and the site has extra safety nets. Section 5 explains what changed.

---

## 2. The log, explained

The file holds **167 entries** from one Worker version (`cebcd2f9-3986-40aa-9c82-c704156b3ee9`), between **06:15:02 and 07:15:15 UTC** (11:15–12:15 Karachi time).

| Count | What | Status / level |
|---|---|---|
| 66 | normal answers | 200 |
| 41 | "not changed since last time" answers (browser cache) | 304 |
| 1 | `/index.html` → `/` redirect | 301 |
| 1 | `GET /api/home`, cancelled by the visitor at 07:12:25 | outcome `canceled` |
| **23** | **`GET /api/home` failed** | **500** |
| 23 | error lines `GET /api/home at async exports.home (index.js:70760:9)` | error |
| 11 | `Database connection error: This socket has been closed.` | error |

These were **not** in the log at all: 400, 401, 403, 404, 422, 429, 502, 503 or 504 errors, database time-outs, "connection refused", missing environment variables, failed logins, or crashes of the whole Worker.

### Error A – `GET /api/home` → 500 (severity: **critical**, the cause of the outage)

- **What it means:** the server code for the home page data (`exports.home` in `backend/controllers/store.controller.js`, line 70760 of the bundled Worker) threw an error. The error handler then answered 500 with "Something went wrong. Please try again."
- **Why it happened:** in part 4 I added a memory copy of the home page data. To avoid loading it twice at the same time, the code kept **one shared "loading in progress" promise** (`homeBusy`). Every visitor who arrived while it was loading waited on that same promise.

  On Cloudflare Workers, each visitor's request has its own database connection and its own lifetime. A promise started by one request belongs to that request. When that request was **cancelled** (07:12:25, `outcome: canceled`), the shared promise was left broken. Its clean-up step (`homeBusy = null`) also never ran.

  So the broken promise stayed in memory, and every later visitor received the same failure **at once**. That is why the failures took only 1–4 ms: no database query was even sent.
- **Responsible file:** `backend/controllers/store.controller.js` (the part 4 cache code).
- **Affected:** the home page (toy rows, banners, age cards).
- **Could it happen again?** With the old code, yes: every time a visitor left during the few hundred milliseconds of loading. It lasted until Cloudflare recycled that Worker instance. With the new code, no (see section 5).

The same shared-promise pattern was also used for the start-up data (`/api/boot.js`). It was luckily not broken this time, but it carried the same risk. It is fixed too.

### Error B – `Database connection error: This socket has been closed.` (severity: **medium**, side effect of the same bug)

- **What it means:** a database connection was used after Cloudflare had already closed it.
- **Why it happened:** the old background refresh of the shared data could run on a connection that belonged to another visitor's request. Once that request finished, Cloudflare closed its connection.

  Looking at the times, these errors appear right next to the refreshes of `/api/boot.js` and `/api/home` (06:15:08, 06:15:14, 06:57:38, 07:12:25, 07:12:50, 07:13:11, 07:15:08).

  The line is written by the connection pool's error handler in `backend/db/index.js`. Requests did not fail because of it; they still answered 200 or 304.
- **Fix:** each refresh now runs only on the database connection of the request that started it, so this situation no longer arises. If these lines still appear occasionally after deploying, they are harmless. They then come from Neon closing idle connections, and Hyperdrive reconnects by itself.

### Observation C – slow first requests (severity: **low**, not an error)

At 06:30:03 (1941 ms), 06:57:38 (1775 ms) and 06:15:18 (3062 ms for `/api/home`) the first request after a quiet period was slow.

**Why:** your Neon database **sleeps when idle** (autosuspend) and needs about 1–3 s to wake up.

**What you can do:** this is normal on Neon's free plan. If you want faster first visits, you can raise or switch off autosuspend in Neon (Project → Compute → Autosuspend; this may cost money). No code change is needed.

### Not the cause

| Possible cause | Checked – result |
|---|---|
| Database down / wrong password | No: product, category and page requests succeeded during the outage |
| Environment variables / secrets | No: nothing in the log about missing settings; all other features worked |
| Login / session problem | No: no 401/403 errors; the failures happened before any login check |
| Time-out or out of memory | No: failures took 1–4 ms; no `exceededCpu` / `exceededMemory` outcomes |
| Cloudflare hosting / deployment | No: the same Worker version served everything else correctly |
| Missing file or dependency | No: the page and scripts loaded (200/304); only `/api/home` answered 500 |

### What the log could not show

The error lines contain only the last line of the error's stack. The error message itself was lost, because the old error handler passed the error object to `console.error`, and Cloudflare's log printed only part of it.

**Fixed:** errors are now logged as one text line containing the error reference, the request, the error name, message, code and full stack (see 5c).

---

## 3. How your API works (your actual project)

### Technology

| Part | What it is | Where |
|---|---|---|
| Hosting | **Cloudflare Workers** (Worker name `zeekaboo-final`), deployed by **Workers Builds** from GitHub `Zeekaboo-official/zeekaboo-final` | `wrangler.jsonc` |
| Web pages | Plain HTML/CSS/JS in `public/`, served by **Workers Static Assets** | `public/` |
| API server | **Express 4** (Node.js), running inside the Worker through Cloudflare's Node.js compatibility | `backend/app.js` |
| Worker entry point | `worker/index.js`: hands every request to Express and runs the hourly jobs | `wrangler.jsonc` → `"main"` |
| Database | **PostgreSQL on Neon**, reached through **Cloudflare Hyperdrive** (binding `HYPERDRIVE`) | `backend/db/index.js` |
| Photos | **Cloudflare R2** bucket `zeekaboo-uploads` (binding `UPLOADS`) | `backend/services/storage.js` |
| Payments | PayFast (online payment) | `backend/routes/payments.routes.js`, `backend/controllers/payments.controller.js` |
| Emails | Your SMTP server (optional) | `backend/services/mailer.js` |

### Folder map

```
worker/index.js                 Cloudflare entry: every request → Express; hourly cron → runScheduledJobs
backend/app.js                  Express app: security headers, /healthz, sessions, CSRF guard, routes, error handler
backend/config/index.js         reads every environment variable (process.env) in one place
backend/routes/
  store.routes.js               public shop API  /api/boot, /api/home, /api/products, /api/orders, /api/contact…
  customer.routes.js            customer accounts /api/account/…
  admin.routes.js               admin panel API  /api/admin/… (admin login required)
  payments.routes.js            PayFast pages and messages /pay/…
  site.routes.js                page addresses (/product/…, /category/…), sitemap, robots, old-address redirects
backend/controllers/            the "handlers": read the request, call services, send the answer
backend/services/               the work: catalog (products), orders, settings, reviews, seo, mailer, storage…
backend/db/index.js             database connection (pg Pool) and the query() / tx() helpers
backend/db/session-store.js     login sessions stored in the "sessions" table
backend/middleware/             security (headers, CSRF), rate limits, auth (login checks), errors (last stop)
backend/utils/memory-cache.js   NEW: the safe memory copy for /api/boot.js and /api/home
public/assets/js/store/core.js  Z.api(): the one function every shop page uses to call the API
```

### A request from start to finish (example: the home page)

1. **Browser** opens `https://zeekaboo.com/`.
2. **Cloudflare** looks at `wrangler.jsonc → assets.run_worker_first`. `/` is on that list, so the **Worker** (`worker/index.js`) receives it.
3. **`worker/index.js`** gives the request its own database context (`runWithRequestDb`) and passes it to **Express** (`backend/app.js`).
4. **Express** runs, in order:
   - security headers
   - the `/healthz` check (only for that address)
   - JSON body reading
   - sessions (for `/api` only)
   - the rate limit and CSRF guard
   - the routes
5. **`backend/routes/site.routes.js`** recognises `/` as the home page. It reads `public/index.html` and adds the SEO tags (`backend/services/seo.js`, which reads settings and products from the database), then sends the HTML.
6. The **page** loads `/api/boot.js`, the start-up data:
   - route: `store.routes.js`, line `r.get('/boot.js', …)`
   - controller: `exports.bootScript` in `store.controller.js`
   - data: `bootData()`, which reads settings, categories, slides, reviews and counts from **PostgreSQL** through `backend/db/index.js` → Hyperdrive → Neon. The result is kept in memory for 20 s.
7. The page script `public/assets/js/store/pages/home.js` calls **`Z.api('/home')`** (`core.js`), which is `fetch('/api/home')`.
   - Route: `r.get('/home', h(c.home))` → `exports.home` → `homeData()`, which makes about 15 product queries, also kept for 20 s.
8. **The answer** is JSON. `Z.api` checks the status:
   - 200: the data goes to the home sections (`sections/home/*.js`), which draw the page.
   - error: `Z.api` throws an error with the message, status and (new) error reference.
9. **If something fails in a handler**, the error reaches `backend/middleware/errors.js`:
   - expected errors (wrong input, not found, not logged in) → 400 / 401 / 403 / 404 with a clear message
   - unexpected errors → 500 with a short message and an **error reference**; the details go to the log

### Logins (authentication)

- **Customers and admins:** a session cookie `zk_sid` (HttpOnly, Secure, SameSite=Lax), valid 14 days and renewed with each visit.
- **Sessions:** stored in the `sessions` table (`backend/db/session-store.js`), so they survive deployments.
- **Password checks:** bcrypt.
- **Email codes:** optional, `backend/services/otp.js`.
- **Admin routes:** checked by `requireAdmin`, and customer routes by `requireCustomer` (`backend/middleware/auth.js`).
- **Form protection:** every POST/PUT/DELETE must send the header `X-Requested-With: zeekaboo` (or `zeekaboo-admin`) and come from your own domain (CSRF guard in `backend/middleware/security.js`).

### Settings and secrets (environment variables)

`backend/config/index.js` reads them from `process.env`. On Cloudflare, `process.env` is filled from `vars` in `wrangler.jsonc` and from the **secrets** in the Cloudflare dashboard. See section 6.

### How it starts and keeps running

- There is no server process to start, restart or keep alive (no PM2, no port).
- Cloudflare starts a Worker instance when a request arrives and stops it when idle. Instances are restarted automatically.
- The "API start command" is the deployment itself: **Workers Builds** runs `npx wrangler deploy` after each push to GitHub. Your `package.json` also has `npm run deploy` for deploying from a computer.
- Inside the Worker, Express listens on an internal port (`app.listen(8080)` in `worker/index.js`). That port is not visible from outside.
- The **API base address** is the site itself: `https://zeekaboo.com/api/…`. The shop scripts call relative addresses (`/api/…`), so there is no separate API URL to configure.
- **Background jobs:** a **Cron Trigger** every hour at minute 17 (`wrangler.jsonc → triggers.crons`) runs `runScheduledJobs`. This cancels unpaid online orders after 24 h and deletes expired sessions and old email codes.
- `npm start` / `server.js` is only for running the same app on an ordinary Node.js server. Your live site does not use it.

---

## 4. Database

| Item | Value |
|---|---|
| Database | PostgreSQL on **Neon** |
| Connection | Cloudflare **Hyperdrive** (id `506bc3ec330141ca9a7d8af40abd15c5`, binding `HYPERDRIVE` in `wrangler.jsonc`). The database password is stored **inside the Hyperdrive configuration** in Cloudflare, not in the code and not in GitHub |
| Code | `backend/db/index.js`: one small pg `Pool` **per request** (max 5 connections). Hyperdrive keeps the real, long-lived connections to Neon pooled |
| Pooling | Yes, in two layers: Hyperdrive pools the connections to Neon, and each request has its own small pool |
| Connection limits | Not exceeded in the log (no "too many connections" errors) |
| Failing queries / time-outs | None in the log |
| Migrations | 001–008 exist. Nothing new in this update. If 007/008 (part 4) are not run yet, the shop still works: reviews without the extra fields, and old WhatsApp sentences hidden in code |
| Schema problems | None in the log |

**This update makes no database change.** No migration and no change to data.

---

## 5. What was changed and why

### a) The actual fix – `backend/utils/memory-cache.js` (new) and `backend/controllers/store.controller.js`

- **Rule:** only finished, plain data is shared between visitors, **never a promise of data that is still loading**.
- Each request that needs to load data loads it **itself**, on its own database connection.
- **Background refresh:** after 20 s the old copy is sent at once and that same request refreshes it. At most one refresh runs every 15 s, controlled by a time stamp, so a cancelled request cannot leave anything stuck.
- **If loading fails** (database briefly unreachable), the last good copy (up to 1 hour old) is sent instead of an error, and the problem is logged. If there is no copy, the error is reported normally, never hidden.
- The admin panel still clears the copies on every save.

### b) Safety nets – `backend/db/index.js`, `backend/db/session-store.js`, `backend/middleware/auth.js`

- **Query time limit:** a database query that gets no answer within **20 s** now fails with an error (`query_timeout`) instead of leaving the page loading forever. Tested by locking a table.
- **Login sessions:** if the database cannot be reached for a moment, reading or extending a login session no longer turns every page into an error. The visitor is treated as logged out for that one request; nothing is deleted. Saving a session (logging in) still reports its error.
- **Logged-in customers:** the same rule applies when loading the customer record.

### c) Clear error messages and references – `backend/middleware/errors.js`

- **Every unexpected error** gets a reference: Cloudflare's Ray ID, e.g. `a6abe552f9d8721a`.
- **Customer sees:** "Sorry, something went wrong on our side. Please try again in a moment." plus the reference. No internal details are shown.
- **Log line:** `[error <ref>] GET /api/home – Error: <message> [code <code>] <stack>`. To find it, search for the reference in Cloudflare Logs.

### d) Health check – `backend/app.js`

`https://zeekaboo.com/healthz` now answers:
- when everything works: `{"ok":true,"database":"ok","dbMs":…,"runtime":"workers","time":…}`
- when the database cannot be reached: status 503, `{"ok":false,"database":"error",…}`

It is never cached.

### e) Pages that cope with failures – `public/assets/js/store/core.js`, `navigation.js`, `pages/home.js`, `pages/shop.js`

- **Retry:** reading data (GET) is tried **once more after 0.8 s** when the network drops or the server answers 500/502/503/504. Sending data (orders, forms) is **never** repeated automatically.
- **Home page:** if the toy lists still cannot be loaded, the rest of the page is shown anyway (slider, age cards, reviews, store details), with a short note, a "Try again" button and the error reference.
- **Other pages:** "This page could not be loaded", the message, **Try again**, **Back to home** and the error reference.
- **All toys page:** the same inside the toy grid.

### Files

| Status | File | Why |
|---|---|---|
| **New** | `backend/utils/memory-cache.js` | safe shared memory copy (the fix) |
| Modified | `backend/controllers/store.controller.js` | uses the new cache; old shared-promise code removed |
| Modified | `backend/middleware/errors.js` | error reference, full error text in the log, `no-store` |
| Modified | `backend/app.js` | richer `/healthz` |
| Modified | `backend/db/index.js` | 20 s query time limit |
| Modified | `backend/db/session-store.js` | brief database problems do not break every page |
| Modified | `backend/middleware/auth.js` | same, for the logged-in customer |
| Modified | `public/assets/js/store/core.js` | one retry for reads, error reference passed on |
| Modified | `public/assets/js/store/navigation.js` | friendly error page with Try again and reference |
| Modified | `public/assets/js/store/pages/home.js` | home page still shown if the toy lists fail |
| Modified | `public/assets/js/store/pages/shop.js` | same for the All toys grid |
| **New** | `docs/INCIDENT_2026-12-16_REPORT.md` | this report |
| **New** | `docs/OPERATIONS_GUIDE.md` | how to check, monitor, deploy and roll back |
| Modified | `README.md` | links to both documents |

Not changed: the design, business logic, database, settings, `wrangler.jsonc` and `package.json`.

---

## 6. Environment variables (settings and secrets)

**Where they are set:** Cloudflare dashboard → Workers & Pages → **zeekaboo-final** → Settings → **Variables and Secrets**.

- Non-secret values are in `wrangler.jsonc → vars`.
- **All of these are backend-only.** The browser never sees them; the shop scripts have no environment variables.
- **Never put secrets in GitHub.** `.dev.vars` (for running on your computer) is in `.gitignore`.

| Variable | Type | Required | Used in | What it does |
|---|---|---|---|---|
| `HYPERDRIVE` | binding (wrangler.jsonc) | **yes** | `backend/db/index.js` | database connection (password stored inside Hyperdrive) |
| `UPLOADS` | binding (R2) | **yes** | `backend/services/storage.js` | product photos |
| `BASE_URL` | var | **yes** | config → emails, SEO, PayFast links | `https://zeekaboo.com` (already in wrangler.jsonc) |
| `NODE_ENV` | var | yes | config | `production` (secure cookies) |
| `SESSION_SECRET` | **secret** | **yes** | sessions, email codes | long random text; signs login cookies |
| `PAYFAST_MERCHANT_ID`, `PAYFAST_SECURED_KEY`, `PAYFAST_MERCHANT_NAME`, `PAYFAST_MODE`, `PAYFAST_BASE_URL` | secret / var | for online payment | `backend/services/payments/` | without them, online payment is hidden and only COD is offered |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ORDER_NOTIFY_EMAIL` | secret / var | for emails | `services/mailer.js` | without them, no emails or email codes; the shop still works |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_RESET`, `ADMIN_NAME` | secret | only to create / reset the owner login | `worker/index.js` | delete `ADMIN_PASSWORD` / `ADMIN_RESET` after use |
| `WHATSAPP_*` | secret | optional | order notifications | not used for ordering |
| `DB_*`, `DATABASE_URL`, `PORT`, `UPLOAD_DIR`, `STORAGE_DRIVER`, `TRUST_PROXY` | – | **not** on Cloudflare | `server.js` (Node only) | only for running on an ordinary server |

**Nothing in the log points to a missing or wrong variable.**

**Exposed secrets:** the only secret ever exposed was the **Neon database password** in an early `wrangler.jsonc` (removed on 15 Dec, part 1). If you have not reset it yet, do this now:
1. Neon → your project → Roles → **Reset password**.
2. Cloudflare → **Hyperdrive** → your configuration → **Edit** → paste the new connection string.

No other secret was ever in the code.

---

## 7. Test results

**Where the tests ran:** Cloudflare's **local** Workers runtime (`wrangler dev`, the same engine as live), with a local PostgreSQL 16 and stand-ins for PayFast and the email server.

**Not tested:** the live site, Neon, Hyperdrive, real PayFast and real email (no access to your accounts).

**About the original failure:** a cancelled request cannot be reproduced exactly here, because the local runtime finishes a request even when the visitor leaves. The cause is therefore shown in two ways:
- the log: the failures begin exactly at the cancelled request, and each takes only 1–4 ms
- a unit test of the new cache with a load that never finishes: the next request still gets its data

### Unit test of the new cache – 7/7 passed

- A request that never finishes does not block the next one.
- A failed load is not remembered; the next request tries again.
- A fresh copy is reused.
- An old copy is sent at once and refreshed in the background.
- With the database down, the last good copy is sent.
- With no copy and the database down, the error is reported, not hidden.
- An admin save clears the copy.

### API test – 42/42 passed

| # | Scenario | Tested |
|---|---|---|
| 1 | Success | `GET /healthz`, `/api/boot`, `/api/boot.js`, `/api/home`, `/api/products` (with filters), `/api/products/:slug`, `/api/pages/:slug`, `/sitemap.xml` → 200 with the right structure; `POST /api/orders` (COD) → 201 with an order number; the same order sent twice → only one order |
| 2 | Invalid request | broken JSON → 400; negative quantity → 400 with a message; unknown sort/limit → safe defaults |
| 3 | Missing fields | contact form → 400 listing the fields; order without customer → 400 |
| 4 | Unauthorised | admin data → 401; customer orders → 401; POST without the shop header → 403; POST from another site → 403 |
| 5 | Database failure (PostgreSQL stopped) | `/healthz` → 503; home data and start-up data still served from the last good copy (also for visitors with a login cookie); the All toys and product pages show "could not be loaded" with the reference and Try again; the home page still opens; after restarting the database everything works again **without restarting the Worker**, and `/healthz` → ok |
| 6 | Missing record | unknown product / page → 404; unknown product page → 404 page |
| 7 | Invalid token | order with a wrong private code → 404; forged session cookie → 401 |
| 8 | Server-side error | 500 with a short message and reference, no internal details; the **same reference is in the log** with the real error text |
| 9 | External service failure | email server down → contact message still saved, visitor gets OK; PayFast unreachable → order saved as **not paid**, customer sees "order saved, try again" (502 page) |
| 10 | Time-out | locked table → the request stops after ~20 s with a 500 and a reference instead of loading forever |

### Full website regression – all passed

| Suite | Result |
|---|---|
| Order flows | 98/98 |
| Part 6 | 61/61 |
| Part 5 | 71/71 |
| Part 4 | 87/87 |
| Part 3 | 82/82 |
| Without PayFast / SMTP keys | 5/5 |

These cover: home, All toys, categories, product pages and gallery, search, cart, checkout (COD, PayFast pay / fail / retry, bank), customer sign-up / login / email codes / account / orders, contact, reviews, newsletter, information pages, clean addresses and redirects, and the admin panel (products, import, photos, categories, stock, orders, customers, reviews, settings) on desktop and phone.
