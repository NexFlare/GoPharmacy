# GoPharmacy

Public disclosure websites for hospital in-patient pharmacies in Uttar Pradesh, built for the UPFSDA order dated 01 Oct 2026. Under that order every pharmacy must publish its license details, pharmacists, weekly stock and, for hospital pharmacies, a PTR/PTC price list, with the website URL and a QR code displayed at the counter.

## What's here

**Public site** (no login)
- `/p/<slug>` (English) and `/hi/p/<slug>` (Hindi): product catalogue with PTR/PTC and stock, brand/generic search with suggestions, compare brands of a generic, table view in the order's column format, pharmacists, license details
- `/p/<slug>/poster`: printable A4 counter poster with QR code

**Admin** (`/admin`, login required, works on phones)
- **Dashboard**: weekly price/stock status with one-tap "still current" confirmation, compliance checklist, public links, poster, recent activity
- **Products & prices**: search/filter, add/edit/remove, one-tap stock toggle, PTC-below-PTR warning
- **Pharmacists**: add/edit/remove (name, registration no., role in English/Hindi, photo upload to S3, resized on the phone)
- **Pharmacy & license**: all public details, with Hindi versions
- **Update stock from BUSY**: upload BUSY's Stock Status report (.xlsx) → preview → apply. Stock from **Cl. Qty** (> 0 = in stock), PTR from **Price**, PTC from the **Avg.Price after Sale** (a 0 keeps the current price). Items not on the list are added as products; generic name and manufacturer (not in the report) are filled in later, by hand or with the price list upload.
- **Price list from BUSY**: upload an item list (or the template, optionally pre-filled with the item names from a stock upload) with manufacturer, generic name, PTR and PTC.
- **Platform admin only**: switch between pharmacies, add a pharmacy with a staff login

Two roles: **admin** (platform operator, every pharmacy) and **staff** (their own pharmacy only). Every change is recorded in an activity log.

## Run locally

```bash
npm install
npm run db:seed    # creates the local database, demo pharmacy and logins (prints passwords once)
npm run dev        # http://localhost:3000/admin  ·  http://localhost:3000/p/demo-city-hospital
```

Locally the app uses an **embedded Postgres** stored in `.data/pglite`, so there's nothing to install. Delete that folder to start over. Stop the dev server before running `db:*` or `user:*` scripts, because the embedded database allows only one process at a time.

## Production

**Step-by-step for AWS Amplify + Supabase: see [DEPLOY.md](DEPLOY.md).** In general, set these environment variables (see `.env.example`):

| Variable | |
|---|---|
| `DATABASE_URL` | Postgres connection string (Supabase, RDS, …). Supabase's pooler on port 6543 works. |
| `SESSION_SECRET` | 32+ random characters (`openssl rand -hex 32`). Required. |
| `NEXT_PUBLIC_SITE_URL` | Public address, used in the QR code. |

Then on each deploy: `npm run db:migrate:deploy` (refuses to run without `DATABASE_URL`), `npm run build`, `npm start`. On AWS Amplify this is set up by `amplify.jsonc`. To create the first admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for one `db:migrate` run (it only does this when no admin exists), or use `user:create`. Don't run `db:seed` in production, because it loads demo data.

`/api/health` reports whether the app can reach the database.

## Logins

```bash
npm run user:create -- --email asha@hospital.in --name "Asha Verma" --role staff --pharmacy demo-city-hospital
npm run user:create -- --email you@example.in --name "Your Name" --role admin
npm run user:create -- --email asha@hospital.in --reset          # new random password
```

Passwords are hashed with scrypt. Sessions are signed httpOnly cookies valid for 7 days, checked by every admin page and action. Failed login attempts are limited per email (stored in the database). Every table has row-level security on, so Supabase's public API can't read it. Add the same to any new table's migration.

## Scripts

| Script | |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Unit tests (validation, passwords, sessions, redirects) |
| `npm run lint` | ESLint |
| `npm run db:generate` | Create a migration after changing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Demo pharmacy and first logins (safe to re-run) |
| `npm run user:create` | Create a login / reset a password |

## Code map

| Path | What it does |
|---|---|
| `src/db/schema.ts` | Tables: pharmacies, pharmacists, products (prices in paise), users, audit_log |
| `src/db/index.ts` | Database client (Postgres via `DATABASE_URL`, else embedded) |
| `src/lib/data.ts` | Public read queries |
| `src/lib/admin/` | Admin queries, server actions, validation |
| `src/lib/busy/` | BUSY Stock Status parser and import planning (pure, unit-tested) |
| `src/lib/auth/` | Passwords, sessions, current user, rate limit |
| `src/app/api/health/route.ts` | Uptime check |
| `amplify.jsonc` | AWS Amplify (Gen 3) build: migrations, then Amplify's Next.js adapter |
| `src/lib/i18n.ts` | English and Hindi UI strings |
| `src/app/admin/` | Admin pages |
| `src/components/PharmacyView.tsx` | Public page, shared by both languages |

## Not built yet

- Self-service password reset (an admin resets it with `user:create --reset`)
