# Zeekaboo – operations guide (checking, logs, deploying, rolling back)

## Your setup

| Part | What it is |
|---|---|
| Hosting | **Cloudflare Workers**, Worker `zeekaboo-final` |
| Deployment | **Workers Builds**: every push to GitHub `Zeekaboo-official/zeekaboo-final` (main branch) builds and deploys automatically |
| Database | Neon PostgreSQL, reached through Cloudflare **Hyperdrive** |
| API | Inside the same Worker, at `https://zeekaboo.com/api/…` |

There is **no server to log in to** and no process to restart. Cloudflare starts, stops and restarts the Worker by itself.

There are two places to run commands:

- **Browser address bar:** just open the address.
- **Terminal on your computer, inside the project folder:**
  - Needs Node.js 20+ and `npm install` once.
  - Then `npx wrangler login` once; a browser opens and you approve.
  - The commands below work on Windows (PowerShell), Mac and Linux.

`curl` comes with Windows 10/11, Mac and Linux. In PowerShell, type `curl.exe` instead of `curl`.

---

## 1. Is the website working?

| What | How | Expected |
|---|---|---|
| Home page | open https://zeekaboo.com/ | page with slider and toys |
| Worker + database | open **https://zeekaboo.com/healthz** | `{"ok":true,"database":"ok","dbMs":…}` |
| Shop data (API) | open https://zeekaboo.com/api/products?limit=1 | JSON starting with `{"items":[{…` |
| Home page data | open https://zeekaboo.com/api/home | JSON with `"all":[…` |

From the terminal:
```bash
curl -i https://zeekaboo.com/healthz
```
- **Expected:** `HTTP/2 200` and `{"ok":true,"database":"ok",…}`.
- **`HTTP/2 503` with `"database":"error"`:** the Worker runs, but the database cannot be reached. See section 5.
- **No answer, or Cloudflare's own error page (5xx with the Cloudflare logo):** the Worker itself fails. See sections 3 and 8.

## 2. Checking single API addresses

```bash
curl -s "https://zeekaboo.com/api/products?limit=2"
curl -s "https://zeekaboo.com/api/products/jigsaw-puzzle-100-pcs"
curl -s "https://zeekaboo.com/api/pages/about"
curl -s -o /dev/null -w "%{http_code}\n" https://zeekaboo.com/api/home
```

On Windows PowerShell, replace `/dev/null` with `NUL`.

| Status | Meaning |
|---|---|
| 200 | fine |
| 304 | fine (browser cache) |
| 400 | the request was wrong (message says what) |
| 401 | not logged in |
| 403 | blocked by the security check (normal for requests from other sites) |
| 404 | not found |
| 429 | too many requests – wait |
| **500** | an error in the server code; the answer contains `"ref": "…"` – look it up in the logs (section 3) |
| 503 from `/healthz` | database not reachable |

**The browser's view:** press F12 → **Network** tab → reload. Red lines are failed requests. Click one to see its status and answer. The **Console** tab shows script errors.

## 3. Reading the server logs

**Dashboard:** Cloudflare → Workers & Pages → **zeekaboo-final** → **Logs**. Observability is switched on in `wrangler.jsonc`.
- Filter by **Status** = Error, or search for an error reference, for example `a6abe552f9d8721a`.
- Each unexpected error now writes one line: `[error <ref>] GET /api/… – Error: <message> [code …]` followed by the stack.
- **Export** gives a JSON file like the one you sent.

**Live, from the terminal:**
```bash
npx wrangler tail zeekaboo-final --format pretty
npx wrangler tail zeekaboo-final --status error --format pretty      # only failed requests
npx wrangler tail zeekaboo-final --search "[error" --format pretty   # only logged errors
```
- **Expected:** a line for every request (`GET https://zeekaboo.com/… - Ok`) while someone uses the site. Stop with Ctrl + C.
- **If it fails:** run `npx wrangler login` again.

**What the common log lines mean:**

| Log line | Meaning | Action |
|---|---|---|
| `[error …] … [code ECONNREFUSED]` / `connect` / `timeout` | database not reachable | section 5 |
| `[error …] … [code 42P01]` | a table is missing (migration not run) | run the migration named in the latest report |
| `[error …] … [code 42703]` | a column is missing (migration not run) | same |
| `[cache] … could not be loaded – sending the copy…` | database had a problem; visitors got the last good data | check `/healthz`; usually passes by itself |
| `[session] could not read the login session…` | brief database problem | same |
| `Database connection error: This socket has been closed.` | Neon closed an idle connection; Hyperdrive reconnects | nothing, unless it comes with 500 errors |
| `Query read timeout` | a database query took more than 20 s | check Neon (section 5) |

## 4. Checking the settings (environment variables)

```bash
npx wrangler secret list --name zeekaboo-final
```
- **Expected:** a list of secret **names**, at least `SESSION_SECRET`, plus PayFast / SMTP names if used. Values are never shown.

Normal settings (`BASE_URL`, `NODE_ENV`…) are in `wrangler.jsonc → vars`. In the dashboard: zeekaboo-final → Settings → **Variables and Secrets**.

**To add or change a secret:**
- Dashboard → Variables and Secrets → Add → type **Secret**, or
- terminal: `npx wrangler secret put SESSION_SECRET --name zeekaboo-final` (it asks for the value).

**Never** write secrets into a file that goes to GitHub.

## 5. Database problems

1. **Open https://zeekaboo.com/healthz.** `"database":"error"` means the database cannot be reached.
2. **Neon:**
   - Open console.neon.tech → your project.
   - Check that the project is not suspended or out of quota (Billing / Usage).
   - Check that the compute is running.
   - Run `SELECT 1;` in the **SQL Editor**.
3. **Hyperdrive:** Cloudflare → **Hyperdrive** → your configuration.
   - It should show "Active" and point to your Neon host.
   - From the terminal: `npx wrangler hyperdrive get 506bc3ec330141ca9a7d8af40abd15c5`.
   - If you changed the Neon password, **Edit** the configuration and paste the new connection string.
4. **Is anything slow?** In Neon → **Monitoring**, look for CPU or connections at the limit.
5. The first visit after a quiet time can take 1–3 s, because Neon wakes from autosuspend. This is normal.

## 6. "Restarting" the backend

Workers cannot be restarted by hand and do not need it. A new deployment replaces all running instances within seconds. To force this without code changes:
- **Dashboard:** zeekaboo-final → **Deployments** → latest → "Redeploy", **or**
- **GitHub:** push any small commit, **or**
- **Terminal:** `npm run deploy`

`npm run deploy` builds the pages, checks the project and runs `wrangler deploy`.

## 7. Deploying changes (frontend and backend together)

The site and the API are one project, so frontend and backend changes deploy the same way:
```bash
git status                       # see what changed
git add -A
git commit -m "describe the change"
git push                         # Workers Builds deploys automatically (1–3 minutes)
```

- **Watch it:** Cloudflare → zeekaboo-final → **Deployments**, or GitHub → the commit's check mark.
- **If the build fails:** open the build log there. Fix the error, then push again. The old version keeps running until a build succeeds.
- **Database migrations:** run them **before** pushing code that needs them. Neon → SQL Editor, then paste the `.sql` file from `database/migrations/`. Take a Neon backup branch first (section 10).

## 8. Verifying a deployment

1. `npx wrangler deployments list --name zeekaboo-final`
   - The top entry should have today's date.
   - Its version ID should match the one in the dashboard.
2. Open `/healthz`. It should show `ok` and `database: ok`.
3. Open the home page, a category, a product, the cart and checkout (stop before paying), then the admin panel.
4. Run `npx wrangler tail zeekaboo-final --status error --format pretty` for a few minutes while clicking around. There should be no lines.

## 9. Rolling back a failed deployment

```bash
npx wrangler deployments list --name zeekaboo-final     # find the last good version ID
npx wrangler rollback <version-id> --name zeekaboo-final
```
- It asks for a short message and confirms. The site switches back within seconds.
- **Dashboard alternative:** zeekaboo-final → Deployments → the older version → **Rollback**.
- **Afterwards:** fix the code and push again; the next push deploys normally.
- **Note:** a rollback does not undo database migrations. Migrations in this project only add tables and columns, so older code keeps working with them.

## 10. Backups

**Neon:** Project → **Branches** → *Create branch* from "now". This is an instant copy of the database.

Do this before every migration. To undo a migration, you can restore or compare from that branch. Neon also keeps a restore window (Project settings → Storage / History retention).

## 11. Watching the site before customers notice

**Uptime check** (free): use a service such as UptimeRobot or Better Stack.
- Watch `https://zeekaboo.com/healthz` every 5 minutes.
- Alert when the status is not 200, or the text does not contain `"database":"ok"`.

**Cloudflare alerts:** Cloudflare → Notifications → *Add* → "Workers – error rate" / "Workers usage" (where available on your plan).

**Weekly look:** Workers → zeekaboo-final → **Metrics** (requests, errors, CPU time) and **Logs** filtered by Error.

**When a customer reports an error:** ask for the **error reference** shown on the page, then search for it in the Logs.
