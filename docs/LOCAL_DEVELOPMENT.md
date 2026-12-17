# Running Zeekaboo on your computer

The site has two parts that run together: the **storefront** (customer pages, Next.js in `src/`) and the **backend**
(Express in `backend/`: API, checkout, payments, admin). Both use a local PostgreSQL database.

| | `npm run dev` (Cloudflare preview) | `npm run dev:node` + `npm run dev:web` (fast editing) |
|---|---|---|
| Runs in | Cloudflare's real Workers runtime (workerd), exactly as live | Express on Node.js (port 3000) + Next.js dev server (port 3001) |
| Open | http://localhost:8787 | **http://localhost:3001** (storefront and admin; it forwards `/api`, `/admin`… to port 3000) |
| Settings file | `.dev.vars` (+ `vars` in `wrangler.jsonc`) | `.env` (both programs read it) |
| Database | Hyperdrive local mode → your local PostgreSQL | `DATABASE_URL` → your local PostgreSQL |
| Photos | local R2 copy in `.wrangler/state/` | `uploads/` folder |
| Changes to `src/` | rebuild: stop and start again (about 1 minute) | show instantly in the browser |
| Changes to `backend/` | stop and start again | Express restarts by itself |
| Use it to | check everything works as it will on Cloudflare; run the tests | work on pages, styles and the backend |

## 1. Install

- **Node.js 20.9 or newer (22 recommended)**: https://nodejs.org
- **PostgreSQL 13+**: https://www.postgresql.org/download/ (Windows/Mac installers, `brew install postgresql@16`, or `sudo apt install postgresql`)

In the project folder:

```bash
npm install
```

## 2. Create a local database

Open `psql` as the `postgres` user (or pgAdmin → Query Tool) and run:

```sql
CREATE ROLE zeekaboo LOGIN PASSWORD 'zeekaboo';
CREATE DATABASE zeekaboo OWNER zeekaboo ENCODING 'UTF8';
```

That matches the `localConnectionString` already in `wrangler.jsonc` and the example `.env`
(`postgresql://zeekaboo:zeekaboo@127.0.0.1:5432/zeekaboo`). If you use another name or password, see step 5.

## 3. Settings

```bash
cp .env.example .env
```

```bash
cp .dev.vars.example .dev.vars
```

(Windows: `copy .env.example .env` and `copy .dev.vars.example .dev.vars`.)

- In `.env`, change `SESSION_SECRET` to any random text of 32+ characters. `BASE_URL` must be the address you open
  in the browser (the backend only accepts forms sent from it): `http://localhost:3001` for the fast-editing mode
  (already set), `http://localhost:3000` if you run only `npm run dev:node`.
- In `.dev.vars`, change `SESSION_SECRET` and, if you like, `ADMIN_EMAIL` / `ADMIN_PASSWORD` (the owner account is
  created on the first start). Add SMTP values there if you want to test emails.

Both files are ignored by git: they never go to GitHub.

## 4. Tables, sample data and your admin account

```bash
npm run migrate
```

```bash
npm run seed
```

```bash
npm run create-admin -- you@example.com "a-long-password" "Your Name"
```

(These read `DATABASE_URL` from `.env`.)

## 5. Start

**Cloudflare preview** (one terminal):

```bash
npm run dev
```

Wrangler first runs the build in `wrangler.jsonc` (admin pages + storefront into `.open-next/`), then serves
http://localhost:8787. Admin: http://localhost:8787/admin/.

**Fast editing** (two terminals):

```bash
npm run dev:node
```

```bash
npm run dev:web
```

Open http://localhost:3001 (use `localhost`, not `127.0.0.1`). Admin: http://localhost:3001/admin/. If Express runs
on another address, set `ZK_API_ORIGIN` in `.env` (default `http://127.0.0.1:3000`).

**Different database name or password for `npm run dev`?** Don't edit `wrangler.jsonc`. Set this environment variable instead:

```bash
export CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="postgresql://user:pass@127.0.0.1:5432/dbname"
```

(Windows PowerShell: `$env:CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="postgresql://user:pass@127.0.0.1:5432/dbname"`.)

**Test the hourly job** (cancel unpaid online orders, delete old sessions) in the Cloudflare preview:

```bash
npx wrangler dev --test-scheduled
```

then open http://localhost:8787/__scheduled?cron=17+*+*+*+*

**Test emails locally:** run any local SMTP catcher (e.g. Mailpit: `SMTP_HOST=127.0.0.1`, `SMTP_PORT=1025`,
`SMTP_SECURE=false`), or the test stand-in `npm run test:mocks` (port 2525, see `tests/README.md`).

**Start fresh in the preview:** delete the `.wrangler/` folder (local R2 photos) and `.open-next/` (build output).

## 6. Before deploying

```bash
npm run typecheck
```

```bash
npm run build
```

`typecheck` checks the storefront's TypeScript. `build` checks every backend file, page links, settings and packages,
runs the full build (admin pages + storefront) and bundles the Worker into `dist/` without uploading anything. Then
run the tests (`tests/README.md`) and follow `docs/CLOUDFLARE_DEPLOYMENT.md`.

## Common problems

| Problem | Fix |
|---|---|
| `npm run dev`: database connection refused | PostgreSQL isn't running, or the connection string is different. See step 5 |
| `password authentication failed` | Wrong user/password in `.env` or in the Hyperdrive local connection string |
| Port 8787, 3000 or 3001 in use | `npx wrangler dev --port 8788`; `PORT=3002` in `.env` (and `ZK_API_ORIGIN=http://127.0.0.1:3002`); `npx next dev -p 3003` (and change `BASE_URL`) |
| Fast-editing mode: forms answer "Forbidden" / logged out immediately | `BASE_URL` in `.env` must be exactly the address you open (`http://localhost:3001`) |
| Fast-editing mode: pages say "could not load" | `npm run dev:node` isn't running, or `ZK_API_ORIGIN` points to the wrong port |
| Storefront change doesn't show in `npm run dev` | stop and start it again (it rebuilds on start) |
| `sharp` install error on `npm install` | Only the Node.js backend needs it. Update Node.js, or `npm install --include=optional sharp` |
| `next dev` creates `AGENTS.md` / `next-env.d.ts` | normal; both are ignored by git |
