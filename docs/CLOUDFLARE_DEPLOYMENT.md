# Putting Zeekaboo live on Cloudflare (dashboard only, no terminal)

> **Moving the live zeekaboo.com from the Pages site?** Follow **docs/LIVE_DEPLOYMENT.md**. It covers backups, uploading
> to GitHub in batches (GitHub's 100-files limit), moving the domain safely and rolling back. This guide is the same setup
> for a brand-new account.

The full shop (storefront, checkout with COD / card & wallet via PayFast / bank transfer, customer accounts and the
admin panel) runs on a **Cloudflare Worker** that deploys from your **GitHub repository**. Orders, products and
customers are stored in a **PostgreSQL database at Neon**. Every step below is done in a web browser.

```
Customer → Cloudflare Worker (this project, from GitHub; worker/index.js)
              ├─ static files (public/ + storefront scripts)   served by Cloudflare from .open-next/assets
              ├─ customer pages (src/, Next.js)                 drawn by the Worker for every visit
              ├─ API, checkout, payments, admin (backend/)      Express app
              ├─ Hyperdrive  ──────────────────────→ Neon PostgreSQL (orders, products, customers, settings)
              └─ R2 bucket "zeekaboo-uploads"       product / category / banner photos, payment screenshots
PayFast (card & wallet payments) ⇄ /pay/payfast/… on your site
```

> **Why not Pages "Upload assets"?** That button only accepts plain website files. The customer pages, saving
> orders, the admin panel and checking PayFast payments need server code and a database, which run on a Worker.

> **Worker name.** `wrangler.jsonc` → `"name"` is currently **`zeekaboo-final`**, while these guides call the Worker
> "zeekaboo". Workers Builds deploys to the Worker named in `wrangler.jsonc`, so the two must match: before the first
> build, check the name of the Worker that is connected to your repository (Workers & Pages) and, if it is different,
> change `"name"` in `wrangler.jsonc` to that name (or rename nothing and let the connected Worker be `zeekaboo-final`).
> This was not changed in version 5, because it decides which live Worker is replaced.

**Accounts you need**
- **Cloudflare**, with the **Workers Paid plan ($5/month)**: Workers & Pages → Plans. It is required: logins check
  passwords with bcrypt, which needs more processing time than the Free plan's 10 ms per request.
- **GitHub**, with your repository `Zeekaboo-official/zeekaboo` (already connected to your "zeekaboo" Worker).
- **Neon** (https://neon.tech): free plan to start.
- Later, for card / wallet payments: a **PayFast merchant account** (https://gopayfast.com).

---

## Step 1: Create the database at Neon (5 minutes)

1. Sign up at **neon.tech** → **Create project**. Name: `zeekaboo`. Region: **AWS Asia Pacific (Singapore)** (closest to Pakistan). PostgreSQL version: the default.
2. Open **SQL Editor** (left menu). Open `database/setup.sql` from this project in Notepad, copy **all** of it, paste it into the editor and click **Run**. This creates the tables.
3. Clear the editor, then do the same with `database/seed.sql` and click **Run**. This adds your store settings, 8 categories, 16 products, 6 information pages and 4 home page slides.
   Optional: `database/catalog/catalog.sql` adds the starter catalogue (216 more toys, 4 more categories, no photos). Read `database/catalog/README.md` first.
4. Go to **Dashboard → Connect**. Turn **Connection pooling OFF** (Cloudflare does its own pooling) and copy the connection string. It looks like `postgresql://neondb_owner:xxxx@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`.
   **This contains your database password: keep it private.** You will paste it only into Cloudflare in step 2.

## Step 2: Connect Cloudflare to the database (Hyperdrive)

1. Cloudflare dashboard → **Storage & databases → Hyperdrive → Create configuration**.
2. Name: `zeekaboo-db`. Choose **Connection string** and paste the Neon connection string from step 1 → **Create**.
3. Copy the configuration's **ID** (a long code like `a1b2c3…`). You need it in step 4.

## Step 3: Create the photo storage (R2)

1. Cloudflare dashboard → **R2 object storage**. If asked, enable R2 (it has a free allowance).
2. **Create bucket** → name: `zeekaboo-uploads` → **Create bucket**. Leave it private.

## Step 4: Put this project on GitHub

1. Open **github.com/Zeekaboo-official/zeekaboo**.
2. Delete what is there now (old files and folders): open each one → "…" → **Delete file / Delete directory** → **Commit changes**.
3. Unzip this project's ZIP on your computer and upload **everything inside its top folder**: `backend`, `database`,
   `docs`, `public`, `src`, `tests`, `tools`, `worker`, `next.config.ts`, `open-next.config.ts`, `tsconfig.json`,
   `package.json`, `package-lock.json`, `wrangler.jsonc`, `server.js`, `README.md`, `.env.example`,
   `.dev.vars.example`, `.gitignore`.
   The easiest way is **GitHub Desktop** (clone the repository, copy the files in, Commit, Push): it has no file
   limit. The website's **Add file → Upload files** takes at most 100 files per upload, so there it has to be done
   in batches (docs/LIVE_DEPLOYMENT.md, Step 5). Files whose name starts with a dot are hidden on Mac / Windows:
   show hidden files so `.gitignore` is uploaded too.
   `package.json` and `wrangler.jsonc` must be at the top level of the repository, not inside a folder.
4. Open `wrangler.jsonc` on GitHub → ✏️ (edit) → under `hyperdrive`, put the ID from step 2 in `"id"` (it currently
   holds the ID of the existing zeekaboo.com Hyperdrive configuration; keep it if that is your account) → **Commit changes**.

Cloudflare starts a build when you commit. The first one may fail because the secrets from step 5 are not there yet.
That's fine.

## Step 5: Settings and secrets in Cloudflare

Cloudflare → **Workers & Pages → your Worker → Settings**.

**Build** (Settings → Build): Git repository `Zeekaboo-official/zeekaboo`, branch `main`, **Build command: empty**,
**Deploy command: `npx wrangler deploy`**, **Root directory: `/`**. Nothing to install by hand: Cloudflare installs the
packages listed in `package-lock.json` itself (including the build tools in `devDependencies`, which are needed).

**Build variable** (Settings → Build → **Variables and secrets**, *not* the Worker's runtime variables): `NODE_VERSION`
= `22`. The storefront (Next.js 16) needs Node.js 20.9 or newer to build.

What happens on every commit: Cloudflare runs `npm ci`, then `npx wrangler deploy`, which runs the build command in
`wrangler.jsonc` (`node tools/pages.js && npx opennextjs-cloudflare build`: admin pages, then the storefront into
`.open-next/`), bundles the Worker and uploads it with the static files from `.open-next/assets`. A build takes about
2–4 minutes.

**Variables and Secrets** → **+ Add** → Type **Secret** for each:

| Name | Value | Needed? |
|---|---|---|
| `SESSION_SECRET` | any long random text, at least 40 characters (letters and numbers). Keeps logins safe. | **Required** |
| `ADMIN_EMAIL` | your email, used to log in to the admin panel | **Required** (first time) |
| `ADMIN_PASSWORD` | a strong password, at least 10 characters | **Required** (first time). Delete it after your first login |
| `ADMIN_NAME` | your name | optional |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ORDER_NOTIFY_EMAIL` | your email provider's details (docs/NOTIFICATIONS.md) | optional: order emails |
| `PAYFAST_MERCHANT_ID`, `PAYFAST_SECURED_KEY` | from PayFast (step 8) | optional: card / wallet payments |

Settings that are not secret (address of the site, PayFast test/live mode…) are in `wrangler.jsonc` → `vars`.
`BASE_URL` is set to `https://zeekaboo.com` (the site also works on its workers.dev address for testing).

## Step 6: Deploy and check

1. **Deployments** tab → open the latest build → **Retry build** (or commit any small change on GitHub).
2. The build log should show `OpenNext build complete`, then end with **Success**, after `Total Upload…` (about
   7 MB, 1.5 MB compressed) and the list of bindings (HYPERDRIVE, UPLOADS, IMAGES, ASSETS).
3. Open **https://<worker-name>.zeekaboo-official.workers.dev/healthz** → `{"ok":true,"database":"ok"}` means the site reached the database.
4. Open the home page: header, slider, categories and products should show. Then a product, **All toys** with a
   filter, the cart, and `/checkout`.
5. Open **/admin/**, log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Your owner account is created on the first visit.
   Then **delete the `ADMIN_PASSWORD` secret** in Cloudflare.

> **"This site can't be reached" / ERR_CONNECTION_RESET in Pakistan:** some Pakistani internet providers (often PTCL)
> cut connections to `*.workers.dev` addresses. Test on mobile data. The lasting fix is your own domain (step 9).

## Step 7: Shop settings in the admin panel

Admin → **Settings**:
- **Payments:** tick Cash on Delivery, Bank transfer and PayFast as you want them.
- **Accounts for bank / wallet transfer:** your bank name, account title, account number / IBAN, and JazzCash /
  Easypaisa numbers. The **Bank transfer** option appears at checkout only when this is filled in.
- Check the WhatsApp number, phone, email and social links. (The number `923001234567` / `0300 1234567` currently
  saved looks like the example from our guides. Replace it with your real number.)

## Step 8: Card & wallet payments with PayFast

1. Apply at **https://gopayfast.com** (they ask for CNIC/NTN, a business bank account and your website).
2. PayFast gives you a **Merchant ID** and **Secured Key**: first for testing (UAT), later for live.
3. Add them as secrets `PAYFAST_MERCHANT_ID` and `PAYFAST_SECURED_KEY` (step 5), and make sure PayFast is ticked in Admin → Settings → Payments.
4. If PayFast asks for your URLs, give them:
   - Return / success / failure URL: `https://YOUR-ADDRESS/pay/payfast/return`
   - Payment notification (IPN / checkout URL): `https://YOUR-ADDRESS/pay/payfast/ipn`
5. Test with PayFast's test cards while `PAYFAST_MODE` is `sandbox` in `wrangler.jsonc`. When PayFast gives you live
   keys: change the two secrets, set `"PAYFAST_MODE": "live"` in `wrangler.jsonc` on GitHub and commit.

Until the two PayFast secrets are set, checkout shows only Cash on Delivery (and Bank transfer once your accounts are
filled in). The card option never appears without a working PayFast connection.

## Step 9: Your own domain (recommended)

1. Cloudflare → **Add a domain** → enter `zeekaboo.com` (or yours) → Free plan → change the nameservers at your domain
   registrar to the two Cloudflare shows.
2. **Workers & Pages → your Worker → Settings → Domains & Routes → Add → Custom domain** → `zeekaboo.com` (and `www.zeekaboo.com`).
3. `BASE_URL` in `wrangler.jsonc` is already `https://zeekaboo.com`. If you use another domain, change it on GitHub → commit, and update the PayFast URLs too.
4. For visitors in Pakistan: in the domain's settings turn **Speed → Settings → HTTP/3 (with QUIC) off**, and under
   **SSL/TLS → Edge Certificates** turn **TLS 1.3 off** (Minimum TLS 1.2). This avoids connection resets on some providers.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Build log: "Could not resolve…" or a Hyperdrive error | `wrangler.jsonc` still has `PASTE-YOUR-HYPERDRIVE-ID-HERE`, or the ID is wrong (step 2/4) |
| Build log: "R2 bucket not found" | Create `zeekaboo-uploads` (step 3) |
| Build log: name mismatch, or a second Worker appears | `"name"` in `wrangler.jsonc` must be the name of the Worker connected to the repository (see "Worker name" at the top) |
| Build log: `You are using Node.js 18…` / Next.js needs a newer Node | Add the build variable `NODE_VERSION` = `22` (step 5) and retry the build |
| Build log: `opennextjs-cloudflare: not found` / `next: not found` | `package-lock.json` was not uploaded, or the packages were installed without devDependencies. Upload `package-lock.json`; don't set `NODE_ENV=production` as a *build* variable |
| Build log: TypeScript or "Module not found" error in `src/…` | a file under `src/` is missing or was edited with a mistake: compare with the ZIP, or run `npm run typecheck` on your computer |
| Pages look unstyled, `/_next/static/…` gives 404 | the build did not finish: open the build log; never upload `.open-next/` or `.next/` by hand |
| `/healthz` shows `"ok":false` | Wrong connection string in Hyperdrive, or pooling was on. Edit the Hyperdrive configuration and paste the direct string |
| Pages say "could not load" / "Something went wrong" / `relation … does not exist` | `database/setup.sql` was not run in Neon (step 1), or `/healthz` is not ok |
| Error 1102 on login | You are on the Workers Free plan. Upgrade to Workers Paid |
| Admin login says wrong password | Check `ADMIN_EMAIL` / `ADMIN_PASSWORD` secrets, then retry the build. To reset a password later, set `ADMIN_RESET=true` with the new `ADMIN_PASSWORD`, open the site once, then delete both |
| Logged out right after logging in | `BASE_URL` must be the exact address you open (https) |
| No card option at checkout | PayFast secrets not set, or PayFast not ticked in Admin → Settings → Payments |
| No bank transfer option | Fill in "Accounts for bank / wallet transfer" in Admin → Settings |
| ERR_CONNECTION_RESET / ERR_QUIC_PROTOCOL_ERROR | Your internet provider; test on mobile data and use your own domain (step 9) |

Live logs: Workers & Pages → your Worker → **Observability** (turn on Workers Logs there if you want to see errors).
