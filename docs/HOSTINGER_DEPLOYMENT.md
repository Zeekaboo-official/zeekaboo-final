> **Alternative deployment.** The main deployment for this version is Cloudflare – see `docs/CLOUDFLARE_DEPLOYMENT.md`.
> This guide is for running the same project as a normal Node.js app on Hostinger instead (`npm start`). Hostinger's
> web/cloud plans only offer MySQL, so the PostgreSQL database must be hosted elsewhere (e.g. Supabase or Neon) –
> see `docs/POSTGRESQL.md`. If you deploy to Cloudflare, you only need Hostinger for the domain (point its
> nameservers to Cloudflare) and, if you like, email.

# Hostinger Deployment Guide – Zeekaboo

This guide takes you from the ZIP to a live `https://zeekaboo.com`. Do the steps in order.

---

## 0. Which Hostinger plan you need (read first)

This website is a **Node.js application with a PostgreSQL database**. A plain HTML hosting setup (uploading files to `public_html`) **cannot run it**.

> **Important – PostgreSQL on Hostinger:** Hostinger's Web and Cloud hosting plans (which run Node.js web apps) offer **MySQL only**; PostgreSQL is supported on Hostinger **VPS** plans. So you have two options:
> 1. **Node.js web app on Hostinger + an external PostgreSQL database** (Supabase, Neon, …). Hostinger's Node.js dashboard can connect Supabase directly (Essentials → Database → Connect). **This guide follows this option.**
> 2. **Hostinger VPS** with Node.js and PostgreSQL installed by you (not covered step by step here).

| Hostinger plan | Can run this site? |
|---|---|
| **Business Web Hosting** | **Yes.** Node.js web apps are supported (up to 5) |
| **Cloud Startup / Professional / Enterprise / Enterprise Plus** | **Yes** (up to 10 Node.js apps) |
| Single, Premium (web hosting) | **Check in hPanel.** Hostinger's own documentation lists Node.js web apps for Business and Cloud plans. If **Websites → Add website → Node.js web app** is not offered on your plan, upgrade to Business |
| VPS | Yes, with PostgreSQL on the same server, but you set up Node.js, PostgreSQL, a process manager (PM2) and Nginx yourself. This guide covers the Web App way |

Hostinger web apps support **Node.js 18, 20, 22 and 24**. Use **22**.

| Setting | Value |
|---|---|
| App type / framework | Express (or "Other") |
| Node.js version | 22 |
| Package manager | npm |
| Root directory | the folder that contains `package.json` (the top of the ZIP's `Zeekaboo-Website` folder) |
| Build command | `npm run build` (only checks the project, nothing is compiled) |
| Output directory | leave empty |
| Entry file | `server.js` |
| Start command | `npm start` |
| Port | set by Hostinger automatically. Do **not** add a `PORT` variable |

**How Hostinger runs it:**
- Hostinger installs the packages, starts `server.js`, and sends your domain's visitors to it.
- The app serves both the website (`public/`) and the API (`/api/...`) on the same address.
- You do **not** copy files into `public_html`. Hostinger puts a small `.htaccess` there for routing. Don't edit or delete it.

**Limitations to know:**
- **The app folder is replaced on every deploy.** Use `STORAGE_DRIVER=database` (the default in `.env.example`) so product, category and banner photos are stored in the database and survive deploys. Payment screenshots are always in the database.
- **Hostinger may pause an app that has no visitors** and wake it on the next visit. The first page after a quiet period can take a few seconds.
- The "cancel unpaid online orders after 24 hours" job runs hourly while the app is awake, and every time an admin opens the dashboard.

---

## 1. Get ready

You need:
- Your hPanel login.
- The domain `zeekaboo.com`.
- The ZIP, unzipped on your computer.
- A GitHub account (recommended) or the "upload archive" option.

---

## 2. Create the PostgreSQL database (external provider)

Hostinger's web/cloud plans don't host PostgreSQL, so create it with a PostgreSQL provider. Example with **Supabase** (free tier available):

1. Sign up at https://supabase.com → **New project** → choose a region close to Pakistan (e.g. Singapore or Mumbai) and a strong **database password** (save it).
2. When the project is ready: **Connect** → copy the connection string of the **Session pooler** or **Direct connection** (port **5432**), e.g.
   `postgresql://postgres.abcdefgh:YOUR-PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`
3. Add `?sslmode=require` to the end. This full string is your `DATABASE_URL`.

Neon (https://neon.tech) works the same way: copy the connection string from the project dashboard (it already ends in `?sslmode=require`).

You don't need to create tables: the app does it on its first start (or run `database/schema.sql` in the provider's SQL editor).
**Moving from the old MySQL site?** Copy your data first – see `docs/POSTGRESQL.md` section 4 – and set `SEED_SAMPLE_DATA=false`.

---

## 3. Put the code on GitHub (recommended)

1. On github.com → **New repository** → name `zeekaboo-website` → **Private** → Create.
2. Open GitHub Desktop → **File → Add local repository** → choose the unzipped `Zeekaboo-Website` folder → if asked, **create a repository** → **Commit to main** → **Publish repository** (keep it private).
3. On github.com, check that `server.js`, `package.json`, `package-lock.json`, `public/`, `backend/`, `database/` and `docs/` are at the **top level**.
4. Check that `.env`, `node_modules` and `uploads` are **not** there. The included `.gitignore` keeps them out.

**No GitHub?** Make a ZIP of the *contents* of the `Zeekaboo-Website` folder, without `node_modules` or `.env`, and choose **Upload your files** in step 4.

---

## 4. Create the Node.js web app

1. hPanel → **Websites** → **Add website** → **Node.js web app**.
2. Choose **Import Git repository** (connect GitHub, then pick `zeekaboo-website` and branch `main`), or **Upload your files**.
3. Pick the domain `zeekaboo.com`, or use the temporary domain for now.
   If `zeekaboo.com` is already used by another website on the plan, Hostinger needs that slot free. Remove the old website first, but only if you don't need it.
4. On the build settings screen, use the values from the table in section 0.

---

## 5. Environment variables

On the same screen, open **Environment variables** and add these values, **without quotes**:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `BASE_URL` | `https://zeekaboo.com` |
| `SESSION_SECRET` | 64 random characters (e.g. https://www.random.org/strings, or `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `DATABASE_URL` | your PostgreSQL connection string from step 2, ending in `?sslmode=require` |
| `DB_SSL` | `true` |
| `ADMIN_EMAIL` | your login email for the admin panel |
| `ADMIN_PASSWORD` | a strong password, 10+ characters. Used only to create the first owner; delete it after the first login |
| `STORAGE_DRIVER` | `database` |
| `SEED_SAMPLE_DATA` | `true` adds your current categories, sample products, pages and banners. Use `false` to start empty |
| `TRUST_PROXY` | `true` |

For emails, also add the `SMTP_*`, `MAIL_FROM` and `ORDER_NOTIFY_EMAIL` values from docs/NOTIFICATIONS.md.

For online payment, also add the `PAYFAST_*` values from docs/PAYMENT_GATEWAYS.md. You can add these later; COD and bank transfer work without them.

**Never** put these values in any file you upload or commit.

---

## 6. Deploy

1. Click **Deploy**. The build log should end with "Build check passed." Database warnings during the build are normal, because the build check may run before the variables are loaded.
2. On the first start, the runtime log shows:
   - `Applied migration 001_schema.sql`
   - `Created the first owner account: …`
   - `Sample data added: …`
   - `Zeekaboo running at https://zeekaboo.com`
3. Open `https://zeekaboo.com/healthz`. It should show `{"ok":true}`, which means the app is reaching the database.
4. Log in at `https://zeekaboo.com/admin/`. Then **remove `ADMIN_PASSWORD`** from the environment variables and restart: website dashboard → **⋮ → Restart**.

**Restart after any change to environment variables.**

---

## 7. Domain and SSL (HTTPS)

1. **Domain bought elsewhere:** set its nameservers to `ns1.dns-parking.com` and `ns2.dns-parking.com`, or follow the DNS records hPanel shows. This can take up to 24 hours.
2. **Temporary domain used in step 4:** website dashboard → **Connect domain** → `zeekaboo.com`. Make sure `www.zeekaboo.com` works too.
3. **SSL:** Hostinger installs a free certificate automatically. Check hPanel → **Security → SSL**: it should say *Active*. If it doesn't, try **Uninstall** then **Install**.
4. `BASE_URL` must be exactly `https://zeekaboo.com`. It is used in emails and in PayFast return links.
5. Behind Cloudflare: set Cloudflare's SSL mode to **Full**.

With `NODE_ENV=production`:
- The app sends HSTS and secure cookies.
- Login cookies only work over **https**.

---

## 8. Live checklist

**Store:**
- [ ] The home page shows the Zeekaboo design.
- [ ] Search, categories and product pages work.
- [ ] Add to cart, go to checkout and place a COD order. You get the thank-you page and an email.
- [ ] Track the order with its number and mobile number.
- [ ] Create an account, log out, use **Forgot password** and receive the email.

**Admin:**
- [ ] The dashboard shows the order.
- [ ] Confirm the order, then cancel it. Stock returns, as shown in the Inventory history.
- [ ] Add a product with a photo. It shows in the store. Then delete it.
- [ ] Settings: enter your real WhatsApp, phone, address and bank/wallet accounts, then save.
- [ ] Admin users: add a staff account if needed.

**Payments:**
- [ ] Bank transfer test order. Upload a screenshot; it appears in the admin order. Mark it Paid.
- [ ] PayFast sandbox test (docs/PAYMENT_GATEWAYS.md), then go live.

**Finish:**
- [ ] Delete the sample products you don't sell.
- [ ] Submit `https://zeekaboo.com/sitemap.xml` in Google Search Console.

---

## 9. Troubleshooting

Open the website dashboard → **Deployments** (build log) and **Runtime logs**.

| You see | Fix |
|---|---|
| `FATAL: SESSION_SECRET must be set…` | Add a 32+ character `SESSION_SECRET` → Restart |
| `password authentication failed for user …` | Wrong password or user in `DATABASE_URL` (special characters in the password must be URL-encoded, e.g. `@` → `%40`) |
| `database "…" does not exist` | Wrong database name at the end of `DATABASE_URL` |
| `no pg_hba.conf entry … no encryption` / `SSL required` | Add `?sslmode=require` to `DATABASE_URL` or set `DB_SSL=true` |
| `self-signed certificate` / `unable to verify the first certificate` | Set `DB_SSL_REJECT_UNAUTHORIZED=false` |
| `ECONNREFUSED` / `timeout` | Wrong host or port in `DATABASE_URL` (use port 5432, session pooler or direct connection) |
| `/healthz` shows `{"ok":false}` | The database is not reachable. Check `DATABASE_URL` |
| "No admin account yet" in the log | Add `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10+ characters) → Restart |
| Locked out of the admin panel | Add `ADMIN_RESET=true` with `ADMIN_EMAIL` and a new `ADMIN_PASSWORD` → Restart → log in → remove `ADMIN_RESET` and `ADMIN_PASSWORD` → Restart |
| Can't stay logged in | Open the site with **https://**. `BASE_URL` must be https and `TRUST_PROXY=true` |
| Photos disappear after a redeploy | Set `STORAGE_DRIVER=database`. Photos uploaded before the switch need uploading again |
| Emails not arriving | Check the `SMTP_*` values (Hostinger: `smtp.hostinger.com`, port 465, `SMTP_SECURE=true`). Look for "Email failed" in the runtime log. Set up SPF/DKIM |
| PayFast not shown at checkout | Both PayFast keys must be set → Restart → tick PayFast in Settings → Payments |
| Build fails at `npm install` | Use Node.js 22 and npm. Make sure `package-lock.json` is included |
| 403 after a redeploy | Don't edit `public_html/.htaccess`. Redeploy to recreate it |

---

## 10. Updating the site

- **Content** (products, prices, stock, photos, banners, pages, settings) is changed in the admin panel. No deploy is needed.
- **Code or design** (files in `public/` or `backend/`):
  1. Edit the files.
  2. Optionally test locally with `npm start` (see README).
  3. Commit and push with GitHub Desktop. Hostinger redeploys automatically.
  4. If something breaks, use **Deployments → rollback**.
- **Database:** never edit tables by hand on the live site. New schema changes go in `database/migrations/002_….sql` and run automatically on the next start.
- **Backups:** your PostgreSQL provider keeps automatic backups (check your plan). Before big changes you can also run `pg_dump --format=custom "$DATABASE_URL" > zeekaboo.dump` on your computer.
