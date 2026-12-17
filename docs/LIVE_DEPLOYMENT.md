# Zeekaboo – Live Deployment Guide (A to Z)

For **your** setup: the shop lives at **https://zeekaboo.com** on **Cloudflare**, the code is in the GitHub repository
**Zeekaboo-official/zeekaboo**, which is connected to the Cloudflare Worker **zeekaboo**, and the database is **Neon PostgreSQL**
(already connected to Cloudflare through **Hyperdrive**). Everything below is done in a web browser: Cloudflare, Neon and GitHub.
No terminal is needed. Optional terminal commands are in Appendix B.

Related documents: `docs/MODERNIZATION_REPORT_DEC17.md` (version 5: what changed, test results) ·
`docs/archive/PROJECT_REPORT.md` (the earlier move from Pages to the Worker) ·
`docs/CLOUDFLARE_DEPLOYMENT.md` (the same steps for a brand-new setup) · `docs/PAYMENT_GATEWAYS.md` · `docs/ADMIN_GUIDE.md`.

> **Already running the Worker?** Version 4.x → 5: **Part 6**. Version 5 (the live site in December 2026) → 6: **Part 7**.
> Parts 1–5 describe the first move from the old Pages site.

---

## Part 1 – Old deployment vs new deployment

| | **Before** (what is live now) | **Now** (this project) |
|---|---|---|
| What it is | Only website files (HTML, CSS, JS, images) | Website files **+ a server program + a database** |
| Where it runs | Cloudflare **Pages** project (you uploaded a ZIP with "Upload assets") | Cloudflare **Worker** "zeekaboo" (built from GitHub) + **Neon** database |
| Products, prices, settings | Written inside a website file (`assets/data/store-data.js`) | Stored in the database, edited in the **admin panel** |
| Orders | Sent to you on WhatsApp; nothing stored on a server | **Saved in the database**, managed in Admin → Orders; emails optional |
| Payments | COD / bank transfer arranged on WhatsApp | **COD, card & wallet (PayFast), bank transfer** at checkout |
| Admin panel, customer accounts | Not working (no server) | Working |
| How to update | Upload a new ZIP | Commit changed files on GitHub → Cloudflare rebuilds automatically |

**Why "Upload assets" can't be used any more.** That button only publishes files. It can't run a program, and it
can't hold secrets or talk to a database. Saving orders, checking passwords, verifying PayFast payments and managing
stock all happen in the server program (`backend/`, started by `worker/index.js`). Cloudflare rejects a project with
server code in that uploader ("does not yet support projects that require a build process").

**What runs where after deployment**

```
Customer's browser ──https──▶ zeekaboo.com  (Cloudflare, your domain, free SSL)
                                   │
                                   ▼
                        Cloudflare Worker "zeekaboo"   (one deployment = website + server)
                        ├─ public/   → static files (images, fonts, admin panel), sent as they are
                        ├─ src/      → customer pages (Next.js), drawn by the Worker for every visit
                        ├─ /api/…    → backend/ (Express): products, cart prices, checkout, accounts, admin
                        ├─ /pay/…    → PayFast return + payment notifications (signature checked)
                        ├─ Hyperdrive ──▶ Neon PostgreSQL  (orders, products, customers, settings, sessions)
                        ├─ R2 bucket "zeekaboo-uploads" (photos uploaded in the admin, payment screenshots)
                        └─ Cron, every hour: cancels online orders unpaid for 24 h, clears old login sessions
```

- **Frontend and backend are deployed together**, as one Worker on one domain. There is no separate API subdomain, so
  the website calls the server at `/api/…` on the same address. No API URL needs setting, no CORS rules are needed,
  and there is no mixed-content risk: everything is https on `zeekaboo.com`.
- **The database is hosted separately** (Neon). The Worker reaches it through **Hyperdrive**, which holds the database
  password. The password is never in the code, in GitHub, or in the browser.
- **No server to keep running.** Cloudflare starts the Worker for each visitor and restarts it automatically.
  There is nothing like PM2 or a control-panel "Node.js app" to manage, and no server reboot to plan for.

## Part 2 – What your hosting needs (all on Cloudflare + Neon)

| Requirement | Needed? | Where |
|---|---|---|
| Running server code | **Mandatory** | Cloudflare Workers, **Workers Paid plan ($5/month)**. Logins check passwords with bcrypt, which needs more than the Free plan's 10 ms of CPU per request |
| PostgreSQL 13+ | **Mandatory** | Neon (you have it). Free plan is fine to start |
| Database connection | **Mandatory** | Cloudflare Hyperdrive (you have it) |
| Photo storage | **Mandatory** (for admin photo uploads and payment screenshots) | Cloudflare R2 bucket `zeekaboo-uploads` |
| Secrets (session key, admin login, PayFast, email) | **Mandatory** (session key + admin) | Worker → Settings → Variables and Secrets |
| Domain + SSL | **Mandatory** | `zeekaboo.com` on Cloudflare (free SSL, automatic) |
| Hourly job | Automatic | Cron Trigger in `wrangler.jsonc` (no setup) |
| Image resizing | Optional (recommended) | Cloudflare Images binding (photos are stored as uploaded without it) |
| Order emails | Optional | Any SMTP mailbox (e.g. your domain email, Brevo, Gmail app password) |
| Card / wallet payments | Optional until you have a merchant account | PayFast Pakistan |
| Build tools on your computer | **Not needed** | Cloudflare installs packages and builds from GitHub |

**What I know from your screenshots and messages:** Cloudflare account `zeekaboo.official@gmail.com`; the Worker
`zeekaboo` connected to `Zeekaboo-official/zeekaboo`; `zeekaboo.com` currently attached to your Pages project; Neon
connected to Cloudflare. **What only you can check:** whether the account is on Workers Paid; whether `setup.sql` /
`seed.sql` have already been run in Neon; the Hyperdrive ID; whether the R2 bucket exists.

---

## Part 3 – Step by step

Each step says what changes and the risk. **Your current live site keeps running until Step 8**, and Step 8 can be
undone in two minutes.

### Step 1 – Back up the live site (nothing changes)
1. **Website:** keep the ZIP you last uploaded to Pages (`zeekaboo-shop-pages-upload.zip`) somewhere safe. Cloudflare
   also keeps every Pages deployment: Workers & Pages → your Pages project → **Deployments**.
2. **Domain settings:** Cloudflare → zeekaboo.com → **DNS → Records**: take a screenshot of all records (especially
   MX/TXT for email). Workers & Pages → Pages project → **Custom domains**: note which names are attached (`zeekaboo.com`, `www…`).
3. **Database:** the live static site has **no database**. Its orders went to WhatsApp, and its products are in
   `store-data.js`, which match `database/seed.sql`. So there are no customer or order records to lose. If you already
   put anything in Neon, back it up: Neon Console → **Branches → Create branch** (name it `backup-before-launch`).
   That is a full copy you can return to.

### Step 2 – Workers Paid plan
Cloudflare → **Workers & Pages → Plans** → **Workers Paid** ($5/month). Add a payment method first (Billing). If your
bank card is refused, ask your bank to enable international online payments.

### Step 3 – Database tables (Neon)
**Risk: none for existing data.** `setup.sql` only creates tables that don't exist (`IF NOT EXISTS`). `seed.sql`
stops with an error, without changing anything, if the content is already there.

1. Neon Console → your project → **Tables**. If you see `products`, `orders`, `settings`… the tables already exist:
   go to point 3.
2. **SQL Editor** → paste all of `database/setup.sql` → **Run**. Then paste all of `database/seed.sql` → **Run**.
   This adds your store settings, 8 categories, 16 products, 6 pages and 4 slides, the same as the current site.
3. Check: in the SQL Editor run `SELECT COUNT(*) FROM products;`. You should get **16**.
4. **Never** run `DROP`, `TRUNCATE` or `DELETE` here unless you mean to remove data. No step in this guide needs them.

### Step 4 – Hyperdrive ID and photo storage (Cloudflare)
1. **Storage & databases → Hyperdrive** → open your configuration → copy its **ID**. Make sure it uses Neon's
   **direct** connection string (Neon → Connect → *Connection pooling* **off**), ending in `?sslmode=require`.
2. **R2 object storage → Create bucket** → name `zeekaboo-uploads` (skip if it exists).

### Step 5 – Upload the project to GitHub
**Risk: none for the live site.** Commits trigger a build of the Worker, not of your Pages site.

GitHub's website accepts **at most 100 files per upload**, and this project has about 275 files, so upload in
**4 batches** (or use **GitHub Desktop**, which has no limit: Part 4). Unzip the project first and work from the
`Zeekaboo-Website` folder. Turn on "show hidden files" (Windows: File Explorer → View → Hidden items; Mac: Cmd+Shift+.)
so the files starting with a dot are visible.

1. **Clear the repository:** open `github.com/Zeekaboo-official/zeekaboo`. Delete old files/folders from earlier
   attempts (open each → **…** → **Delete file** / **Delete directory** → **Commit changes**).
2. **Batch 1 (about 90 files):** on the repository's main page → **Add file → Upload files** → drag in the folders
   `backend`, `database`, `tools`, `worker` and the files `package.json`, `package-lock.json`, `wrangler.jsonc`,
   `next.config.ts`, `open-next.config.ts`, `tsconfig.json`, `server.js`, `README.md`, `.env.example`,
   `.dev.vars.example`, `.gitignore` → **Commit changes**.
3. **Batch 2 (about 55 files):** drag in the folders `docs` and `tests` → **Commit changes**. Then open this address:
   `https://github.com/Zeekaboo-official/zeekaboo/upload/main/public`
   (it uploads into a `public` folder). From your `public` folder drag in **everything except `assets`**: the
   folders `admin`, `pages` and the file `_headers` → **Commit changes**.
4. **Batch 3 (about 50 files):** open `https://github.com/Zeekaboo-official/zeekaboo/upload/main/public` again → drag in the
   **`assets`** folder → **Commit changes**.
5. **Batch 4 (about 85 files):** on the repository's main page → **Add file → Upload files** → drag in the **`src`**
   folder → **Commit changes**. (Builds started by batches 1–3 fail because `src` is missing; that is expected.)
6. **Check:** the repository's top level shows `backend`, `database`, `docs`, `public`, `src`, `tests`, `tools`,
   `worker`, `package.json`, `wrangler.jsonc`, `next.config.ts`…, and `src/app/layout.tsx` exists.
7. **Hyperdrive ID:** open `wrangler.jsonc` on GitHub and check that `"id"` under `hyperdrive` is the ID from Step 4
   (✏️ → change it → **Commit changes** if not).

(Easier for the future: install **GitHub Desktop**. It has no file limit. See Part 4.)

Files that must **never** go to GitHub: `.env`, `.dev.vars` or any file with real passwords. The project doesn't
contain any; keep it that way.

### Step 6 – Worker settings and secrets (Cloudflare)
Workers & Pages → **zeekaboo** → **Settings**.

**Build:** Git repository `Zeekaboo-official/zeekaboo`, branch `main` · **Build command:** *(empty)* ·
**Deploy command:** `npx wrangler deploy` · **Root directory:** `/`. Cloudflare installs the packages from
`package-lock.json` itself; `npx wrangler deploy` then builds the customer pages (OpenNext) and uploads everything.
**Build variables** (Settings → Build → Variables and secrets): add `NODE_VERSION` = `22` (Next.js needs Node.js 20.9+).

**Worker name:** `"name"` in `wrangler.jsonc` is `zeekaboo-final`. It must be the name of the Worker connected to the
repository: if your Worker is called `zeekaboo`, change `"name"` to `"zeekaboo"` on GitHub before the build.

**Variables and Secrets** → **+ Add** → Type **Secret** (values are hidden after saving):

| Name | What to enter | Required | Secret? |
|---|---|---|---|
| `SESSION_SECRET` | 40+ random letters and numbers (e.g. from a password manager's generator) | **Yes** | Yes, never share |
| `ADMIN_EMAIL` | your admin login email | **Yes** (first launch) | Yes |
| `ADMIN_PASSWORD` | strong password, 10+ characters | **Yes** (first launch), then delete | Yes, never share |
| `ADMIN_NAME` | your name | No | – |
| `SMTP_HOST` `SMTP_USER` `SMTP_PASS` `MAIL_FROM` `ORDER_NOTIFY_EMAIL` | your mailbox's SMTP details (docs/NOTIFICATIONS.md) | No (order emails) | `SMTP_PASS` yes |
| `PAYFAST_MERCHANT_ID` `PAYFAST_SECURED_KEY` | from PayFast (Step 10) | No (card/wallet) | `PAYFAST_SECURED_KEY` yes |

**Already set in `wrangler.jsonc` → `vars`** (not secret, no action): `BASE_URL=https://zeekaboo.com`,
`NODE_ENV=production`, `STORAGE_DRIVER=r2`, `TRUST_PROXY=true`, `UPLOAD_MAX_MB=8`, `SMTP_PORT=465`, `SMTP_SECURE=true`,
`PAYFAST_MODE=sandbox`, `PAYFAST_MERCHANT_NAME=Zeekaboo`.
**Not used on Cloudflare:** `DATABASE_URL`, `DB_*`, `PORT`, `UPLOAD_DIR` (these are for the Node.js-hosting option).
**Frontend variables:** none. The customer pages and website files contain no keys or passwords.

> Add secrets here only, as type **Secret**. Plain-text variables added in the dashboard are replaced by
> `wrangler.jsonc` on every deploy; secrets are kept.

### Step 7 – Deploy and test on the Worker's own address (live site untouched)
1. **Deployments** tab → latest build → **Retry build** (or commit any small change on GitHub).
2. The build log should show `OpenNext build complete`, `Total Upload…`, the bindings (`env.HYPERDRIVE`, `env.UPLOADS`, `env.IMAGES`,
   `env.ASSETS`) and end with **Success**. Errors: see Part 5.
3. Open `https://<worker-name>.zeekaboo-official.workers.dev/healthz` → `{"ok":true,"database":"ok"}` = the Worker reached Neon.
   If PTCL gives *connection reset*, use **mobile data** (Part 5).
4. Open the home page on that address and click around (categories, a product, add to cart).
5. Open `/admin/` → log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Your owner account is created on this first visit.
   **Then delete the `ADMIN_PASSWORD` secret.**
6. Place a test **Cash on Delivery** order. Check it in **Admin → Orders**, then cancel it there (stock goes back).

Everything works on this address. Only PayFast's return links and links in emails point to `zeekaboo.com` (by design).

### Step 8 – Move zeekaboo.com from the Pages site to the Worker
**What changes:** visitors to zeekaboo.com get the new shop. **Risk:** a few minutes of switching. **Undo:** reverse
the two steps (the Pages site is unchanged and still there).

1. Workers & Pages → **your Pages project** → **Custom domains** → `zeekaboo.com` → **⋯ → Remove**. Do the same for `www.zeekaboo.com` if listed.
2. Workers & Pages → **zeekaboo** (Worker) → **Settings → Domains & Routes → + Add → Custom domain** → `zeekaboo.com` → **Add domain**. Repeat for `www.zeekaboo.com`.
   Cloudflare creates the DNS records and the SSL certificate itself. Don't edit DNS by hand.
3. Wait 2–5 minutes, then open `https://zeekaboo.com` and `https://zeekaboo.com/healthz`.

Your email (MX/TXT records) is not affected.

### Step 9 – SSL and settings for Pakistani visitors
Cloudflare → **zeekaboo.com**:
- **SSL/TLS → Overview:** *Full (strict)* (or leave *Full*). **Edge Certificates → Always Use HTTPS: On.**
- **Speed → Settings → Protocol Optimization → HTTP/3 (with QUIC): Off**, and **SSL/TLS → Edge Certificates →
  TLS 1.3: Off** (Minimum TLS Version 1.2). Some Pakistani providers (often PTCL) reset these connections.
- **Security → WAF → Rate limiting rules** (one rule on the Free plan): *URI Path* in `/api/admin/login`,
  `/api/account/login`, method POST → more than 10 requests per minute per IP → Block for 10 minutes.

### Step 10 – Payments
In **Admin → Settings → Payments**:
- **Cash on Delivery:** ticked. Works immediately. Orders are saved as *Unpaid* until you mark them *Paid* after delivery.
- **Bank transfer:** tick it **and** fill in **Accounts for bank / wallet transfer** with your real bank name, account
  title, account number / IBAN (and JazzCash/Easypaisa if you use them). The option appears at checkout only then.
  Customers add the transaction ID or a screenshot on their order page. You check it and mark the order *Paid*.
- **Card / wallet (PayFast):** apply at https://gopayfast.com (CNIC/NTN, business bank account, website). PayFast gives:
  - **Merchant ID** and **Secured Key**: add them as the secrets `PAYFAST_MERCHANT_ID` and `PAYFAST_SECURED_KEY` (Step 6), then redeploy.
  - Give PayFast these addresses: return URL `https://zeekaboo.com/pay/payfast/return`, notification (IPN) URL `https://zeekaboo.com/pay/payfast/ipn`.
  - **Sandbox first:** `PAYFAST_MODE` is `sandbox`. Pay with PayFast's test card. The order must show *Payment received*; a cancelled payment shows *Payment was not completed*.
  - **Live:** with live keys, replace the two secrets, edit `wrangler.jsonc` on GitHub → `"PAYFAST_MODE": "live"` → commit. Make one small real payment.
  - The card option stays hidden at checkout until both keys are set. Orders are marked *Paid* **only** after PayFast's signed reply passes the server check.
- Also in Settings: replace the WhatsApp/phone number (`0300 1234567` is an example number from our guides), and check the email and social links.

### Step 11 – Test the live site (checklist)
- [ ] `https://zeekaboo.com/healthz` → `{"ok":true}`; `http://` redirects to `https://`; `www` works
- [ ] Home: announcement bar, sticky header, category bar, hero slides change by themselves, product rows
- [ ] **All toys** with filters (age, price, in stock) and sorting, a category page, search (e.g. "car"), product page
      (photos, zoom), **Add to cart**, **Buy now**, cart drawer (+/−, remove)
- [ ] Checkout: empty form shows messages; choosing a city sets the province; shipping fee changes for other cities
- [ ] **COD order** → confirmation page with order number → appears in **Admin → Orders** → change status
- [ ] **Bank transfer order** (after Step 10) → account details shown → add a transaction ID on the order page → visible in admin
- [ ] **PayFast sandbox** order (after keys) → paid → *Payment received*; cancelled → *not completed*
- [ ] Register a customer account, log in, see the order under **My account**
- [ ] Admin: upload a product photo (goes to R2), edit a price, check **Inventory**
- [ ] Phone and tablet: open the same pages; nothing runs off the screen
- [ ] Order email arrives (only if SMTP secrets are set)

### Step 12 – Final checks
- Workers & Pages → zeekaboo → **Observability**: turn on **Workers Logs** and check there are no repeated red errors.
- **Settings → Triggers** shows the cron `17 * * * *`.
- Admin → Settings → the payments section shows which methods are ready.
- Keep the old Pages project for a week as a fallback, then delete it if you like.

---

## Part 4 – Future updates (without losing data)

**The database is never touched by a deploy.** Deploying only replaces the Worker's code and website files. Orders,
customers, products and photos (in Neon and R2) stay as they are.

| You want to… | Do this |
|---|---|
| Change products, prices, stock, slides, pages, settings | **Admin panel.** No deploy needed |
| Change design or text of customer pages (`src/…`) | Edit the file on GitHub (✏️) or upload the changed file into the same folder → **Commit** → Cloudflare rebuilds in 2–4 min. Where things are: README section 9 |
| Change images, fonts or the admin panel (`public/…`) | Same: commit on GitHub |
| Change server code (`backend/…`) | Same: commit on GitHub. Each deploy is a new version |
| Change a secret | Worker → Settings → Variables and Secrets → edit → then **Deployments → Retry** (or any commit) |
| Change `BASE_URL`, `PAYFAST_MODE` | Edit `wrangler.jsonc` on GitHub → commit |
| A database change (new table/column) | A developer adds a **new** file `database/migrations/003_….sql` (never edit old ones). **Before** deploying the code that needs it: back up (Neon → Branches → Create branch), then run that one file in the **Neon SQL Editor**, then commit the code |

- **Avoid downtime:** deploys switch over instantly; visitors don't see a broken half-state. For risky changes, test
  on `https://zeekaboo.zeekaboo-official.workers.dev` right after the build, before telling customers.
- **Roll back:** Workers & Pages → zeekaboo → **Deployments** → pick the previous working version → **Rollback**.
  This is instant and doesn't touch the database.
- **Database restore:** Neon Console → **Branches/Restore**. You can restore to a backup branch, or to an earlier moment
  within your plan's history window.
- **GitHub Desktop** (recommended for bigger updates): install, **Clone** `Zeekaboo-official/zeekaboo`, copy changed files
  into that folder, write a summary, **Commit to main → Push origin**. No 100-file limit.

---

## Part 5 – Troubleshooting

| Problem | Cause → fix |
|---|---|
| Build: "Missing entry-point" / "Could not detect a directory containing static files" | `wrangler.jsonc` is not at the top level of the repository → redo Step 5 |
| Build: Hyperdrive error / "PASTE-YOUR-HYPERDRIVE-ID-HERE" | Paste the real ID into `wrangler.jsonc` (Step 5.6) |
| Build: R2 bucket not found | Create `zeekaboo-uploads` (Step 4) |
| Build: error about `images` / Images binding | Images is not enabled on the account: Cloudflare → Images → enable, or delete the 3-line `"images"` block in `wrangler.jsonc` (photos are then stored as uploaded) |
| Build: name mismatch, or a second Worker appears | `"name"` in `wrangler.jsonc` must be the name of the Worker connected to the repository (Step 6) |
| Build: Node.js version error from Next.js | Build variable `NODE_VERSION` = `22` (Step 6) |
| Build: `opennextjs-cloudflare: not found` | `package-lock.json` missing from GitHub, or `NODE_ENV=production` set as a *build* variable (remove it) |
| Build: error in a `src/…` file | That file is missing or was edited with a mistake; compare with the ZIP |
| `/healthz` → `{"ok":false}` | Hyperdrive can't reach Neon: wrong/expired connection string or pooled string → edit the Hyperdrive configuration |
| "could not load" / `relation "products" does not exist` | Step 3 not done |
| Error 1102 on login | Not on Workers Paid (Step 2) |
| Admin login fails | Check the two secrets, retry the build, open `/admin/` again. Forgotten password later: add secret `ADMIN_RESET=true` + new `ADMIN_PASSWORD`, open the site once, log in, delete both |
| Logged out immediately | Open the site with `https://`. Check `SESSION_SECRET` is set |
| No card option at checkout | PayFast secrets missing, or PayFast not ticked in Admin → Settings |
| No bank option | Bank accounts not filled in Admin → Settings |
| ERR_CONNECTION_RESET / ERR_QUIC_PROTOCOL_ERROR | Internet provider blocking. Test on mobile data; apply Step 9 |
| zeekaboo.com still shows the old site | The domain is still on the Pages project (Step 8.1), or browser cache → Ctrl+Shift+R |

**Logs:** Workers & Pages → zeekaboo → **Observability** (or **Logs → Begin log stream** for live requests).

---

## Appendix A – Database and server details

- **Database type:** PostgreSQL (Neon). Driver: `pg`. Connection: `backend/db/index.js`, through Cloudflare Hyperdrive
  (binding `HYPERDRIVE`); on a Node.js server through `DATABASE_URL` or `DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD`.
- **Tables (21):** `admins`, `customers`, `customer_addresses`, `password_resets`, `categories`, `products`, `product_images`,
  `inventory_movements`, `media`, `coupons`, `orders`, `order_items`, `order_events`, `order_status_history`, `payments`,
  `payment_logs`, `payment_proofs`, `banners`, `pages`, `settings`, `sessions` (plus `schema_migrations`, which records
  applied migrations). Defined in `database/migrations/001_schema.sql` and `002_checkout_address.sql`.
- **Migration 002** only **adds** columns to `orders` (first/last name, province, area, street, house, postal code,
  shipping method), each with a default value. It doesn't change or remove existing data.
- **Starting content:** `database/seed.sql` (Neon SQL Editor) = `npm run seed` (terminal).
- **Server entry points:** `worker/index.js` (Cloudflare: routing, storefront, backend) and `server.js` (Express alone
  on Node.js, for local development). Both run the same Express app in `backend/app.js`. Since version 5 the customer
  pages are a Next.js app that runs only on the Cloudflare Worker; a Node.js-only host (e.g. Hostinger) can no longer
  serve the full shop.
- **API:** `/api/boot.js`, `/api/products`, `/api/cart/quote`, `/api/orders`, `/api/track`, `/api/pages/:slug`,
  `/api/account/*`, `/api/admin/*`, `/pay/payfast/*`, `/healthz`.

## Appendix B – Optional terminal commands (on your own computer, never needed for the steps above)

Install Node.js 22 (20.9 or newer) first. Run these in the unzipped `Zeekaboo-Website` folder.

| Command | What it does | Result |
|---|---|---|
| `npm ci` | installs the exact packages from `package-lock.json` | `added … packages` |
| `npm run build` | checks all files, builds the customer pages and the Worker into `dist/` without uploading | `✓ …`, `--dry-run: exiting now.` |
| `npx wrangler login` then `npx wrangler deploy` | deploys from your computer instead of GitHub | the Worker's address |
| `DATABASE_URL="postgresql://…neon…" npm run migrate` | applies only migration files not yet applied (safe to repeat) | `Database is up to date.` |
| `pg_dump --format=custom "postgresql://…neon…" > zeekaboo-backup.dump` | full database backup to a file | a `.dump` file |
| `npx wrangler tail` | live logs of the deployed Worker | one line per request |

---

## Part 6 – Updating the live Worker to version 5 (new storefront)

Version 5 replaces the customer pages (new design, Next.js). The database, the admin panel, payments, secrets,
Hyperdrive, R2 and the domain stay as they are. **No database change and no new secret is needed.**

1. **Backup (2 min):** Neon → Branches → Create branch `before-v5` (nothing is changed in the database, this is only a
   safety copy). In Workers & Pages → your Worker → **Deployments**, note the current live version: it is your rollback.
2. **Worker name:** compare `"name"` in this ZIP's `wrangler.jsonc` (`zeekaboo-final`) with the name of your live
   Worker. If they differ, change `"name"` in the ZIP's `wrangler.jsonc` to your Worker's name **before** uploading.
   Also check that `"id"` under `hyperdrive` and `"bucket_name"` under `r2_buckets` match your live ones (they are the
   same values as in version 4).
3. **Build variable:** Worker → Settings → Build → Variables and secrets → add `NODE_VERSION` = `22`.
4. **Test first on a branch (recommended):** with GitHub Desktop create a branch `v5`, copy the ZIP's files in
   (replacing the old ones, and **deleting** the files that version 5 removed: `public/index.html`,
   `public/assets/js/store/`, `public/assets/css/store/`, `public/assets/js/site.js`, `site-config.js`, `brand.js`,
   and every `public/pages/*.html` except `404.html`), commit and push. If **non-production branch builds** are on
   (Settings → Build → Branch control), Cloudflare builds a **preview version** with its own address: run the
   checklist of Step 11 there. (Previews use the same live database: place test orders only with COD and cancel them.)
5. **Go live:** merge `v5` into `main` (GitHub → Pull requests → New → Merge), or upload the files to `main` as in
   Step 5 (remove the old files listed above first). The build takes 2–4 minutes; visitors switch over instantly.
6. **Check** the Step 11 checklist on `https://zeekaboo.com`.
7. **If anything is wrong:** Deployments → the version from point 1 → **Rollback** (instant; the database was not
   changed, so nothing else needs undoing). Old shop links (`/p/…`, `/c/…`, `/pages/….html`) redirect to the new
   addresses, so customers' saved links keep working.


---

## Part 7 – Updating the live site to version 6 (catalogue, brands, wish lists)

Live zeekaboo.com runs version 5 (checked on 17 December 2026: 16 products, no product photos, Cash on Delivery the
only payment option switched on). Version 6 needs **one additive database update** and, optionally, the starter
catalogue. Nothing in your existing products, orders or customers is changed.

1. **Backup (2 min):** Neon → Branches → Create branch `before-v6`. In Workers & Pages → your Worker → **Deployments**,
   note the current version (your rollback).
2. **Database update (1 min):** Neon → SQL Editor → paste all of `database/migrations/009_catalog_v6.sql` → **Run**.
   It only adds the `brands` and `wishlist_items` tables and new columns with defaults. Version 5 keeps working with it,
   so this can be done before the new code goes live.
3. **New code:** put the files on GitHub as in Part 6 (GitHub Desktop recommended; there are no files to delete this
   time). Workers Builds deploys it. Check the build log ends with **Success**.
4. **Check:** `/healthz`, the home page (new "Explore our toy world" categories), a product page (tabs), search
   suggestions (type "car"), the heart on a toy and `/wishlist`, Admin → **Brands**.
5. **Starter catalogue (optional) – read `database/catalog/README.md` first.** It adds 216 toys with starting prices
   and stock and **no photos**. To add them hidden and switch them on one by one after checking:
   `DATABASE_URL="postgresql://…neon…" npm run catalog:import -- --hidden`. To add them visible without a terminal:
   Neon → SQL Editor → paste `database/catalog/catalog.sql` → Run. Running either again adds nothing twice.
6. **Photos:** Admin → Products → Import → photos named by SKU (list: `database/catalog/photos-needed.csv`).
7. **Rollback:** Deployments → the version from point 1 → **Rollback**. Version 5 works with the updated database.
   To remove the starter catalogue instead, hide the toys (Admin → Products, filter by SKU "ZKC-") rather than delete.
