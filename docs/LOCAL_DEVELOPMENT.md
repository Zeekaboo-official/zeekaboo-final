# Running Zeekaboo on your computer

You can run the site in two ways. Both use the same code and a local PostgreSQL database.

| | `npm run dev` (Cloudflare preview) | `npm run dev:node` (Node.js) |
|---|---|---|
| Runs in | Cloudflare's real Workers runtime (workerd), on your computer | Normal Node.js |
| Address | http://localhost:8787 | http://localhost:3000 |
| Settings file | `.dev.vars` (+ `vars` in `wrangler.jsonc`) | `.env` |
| Database | Hyperdrive local mode → your local PostgreSQL | `DATABASE_URL` → your local PostgreSQL |
| Photos | Local R2 copy in `.wrangler/state/` | `uploads/` folder |
| Use it to | check everything works as it will on Cloudflare | quick backend work; it restarts when backend files change |

Frontend changes (HTML, CSS, JS in `public/`) show on reload in both modes.

## 1. Install

- **Node.js 20, 22 or 24**: https://nodejs.org
- **PostgreSQL 13+**: https://www.postgresql.org/download/ (Windows/Mac installers, `brew install postgresql@16`, or `sudo apt install postgresql`)

In the project folder:

```
npm install
```

## 2. Create a local database

Open `psql` as the `postgres` user (or pgAdmin → Query Tool) and run:

```sql
CREATE ROLE zeekaboo LOGIN PASSWORD 'zeekaboo';
CREATE DATABASE zeekaboo OWNER zeekaboo ENCODING 'UTF8';
```

That matches the `localConnectionString` already in `wrangler.jsonc`
(`postgresql://zeekaboo:zeekaboo@127.0.0.1:5432/zeekaboo`). If you use another name or password, see step 4.

## 3. Settings

```
cp .env.example .env            (Windows: copy .env.example .env)
cp .dev.vars.example .dev.vars  (Windows: copy .dev.vars.example .dev.vars)
```

In `.env` set at least:

```
NODE_ENV=development
BASE_URL=http://localhost:3000
SESSION_SECRET=any-long-random-text-of-32-or-more-characters
DATABASE_URL=postgresql://zeekaboo:zeekaboo@127.0.0.1:5432/zeekaboo
STORAGE_DRIVER=local
```

`.dev.vars` is already filled in for local use. Add SMTP values there if you want to test emails.

## 4. Tables, sample data and your admin account

```
npm run migrate
npm run seed
npm run create-admin -- you@example.com "a-long-password" "Your Name"
```

(These read `DATABASE_URL` from `.env`.)

## 5. Start

```
npm run dev          # Cloudflare preview  → http://localhost:8787   admin: /admin/
npm run dev:node     # Node.js             → http://localhost:3000   admin: /admin/
```

**Different database name or password for `npm run dev`?** Don't edit `wrangler.jsonc`. Set this environment variable instead:

```
# macOS / Linux
export CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="postgresql://user:pass@127.0.0.1:5432/dbname"
# Windows PowerShell
$env:CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="postgresql://user:pass@127.0.0.1:5432/dbname"
```

**Test the hourly job** (cancel unpaid online orders, delete old sessions) in the Cloudflare preview:

```
npx wrangler dev --test-scheduled
# then open http://localhost:8787/__scheduled?cron=17+*+*+*+*
```

**Test emails locally:** run any local SMTP catcher (e.g. Mailpit: `SMTP_HOST=127.0.0.1`, `SMTP_PORT=1025`, `SMTP_SECURE=false`).

**Start fresh in the preview:** delete the `.wrangler/` folder (local R2 photos).

## 6. Before deploying

```
npm run build
```

This rewrites the page files from `tools/pages.config.json`, checks every JavaScript file, page links, settings and
packages, and builds the Cloudflare bundle into `dist/` without uploading anything. Then follow
`docs/CLOUDFLARE_DEPLOYMENT.md`.

## Common problems

| Problem | Fix |
|---|---|
| `npm run dev`: database connection refused | PostgreSQL isn't running, or the connection string is different. See step 5 |
| `password authentication failed` | Wrong user/password in `.env` or in the Hyperdrive local connection string |
| Port 8787 or 3000 in use | `npx wrangler dev --port 8788`, or `PORT=3001` in `.env` |
| Logged out immediately (Node.js) | `BASE_URL` must be `http://localhost:3000` (no https locally) |
| `sharp` install error on `npm install` | Only the Node.js mode needs it. Update Node.js, or `npm install --include=optional sharp` |
