# Archive

Earlier update reports (December 2026, versions 4.x), the incident report of 16 December and the old guide for
hosting the shop on a Node.js server (Hostinger). They are kept for reference only.

Since version 5 the customer pages are a Next.js app on the Cloudflare Worker: for current instructions see the main
`README.md` and `docs/MODERNIZATION_REPORT_DEC17.md`. Database migration files mentioned in these reports are still in
`database/migrations/` and are applied by `database/setup.sql` / `npm run migrate`.
