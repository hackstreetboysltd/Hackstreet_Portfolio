# Hackstreet Boys Limited

Company site for **Hackstreet Boys Limited**. Home, products, about, and collaborate.

## Run locally

```bash
./start.sh
```

`start.sh` runs the Vite app and the API on port 3001 so `/api` proxy requests work.

Or run both manually:

```bash
npm install
npm run dev:api   # terminal 1 — port 3001
npm run dev       # terminal 2 — proxies /api to 3001
```

## EmailJS

Copy `.env.example` to `.env` and fill in the EmailJS keys.

Buy template fields:

- `to_email`
- `request_type`
- `suite_name`
- `from_name`
- `from_email`
- `organisation`
- `message`

Collaborate template fields:

- `to_email`
- `request_type`
- `intent`
- `suite_or_service`
- `from_name`
- `from_email`
- `message`

## Build

```bash
npm run build
npm run preview
```

## API, checkout, and admin

The site uses one Vercel serverless entry (`api/index.ts`) with API code in `server/`, plus Postgres for apps, Google sign-in, Paystack M-Pesa checkout, and `/admin`. Helpers must stay out of `api/` so Hobby deploys stay under the 12-function limit.

### Postgres (local)

```bash
docker compose up -d postgres
cp .env.example .env   # DATABASE_URL points at localhost:5433
npm run db:migrate
npm run db:seed        # optional — empty DB is seeded on first API boot
```

Compose publishes Postgres on host port **5433** (same pattern as Sherehe).

### Deploy on Vercel + Neon

Production Postgres is Neon via the Vercel marketplace integration. The integration injects `DATABASE_URL` on the project.

1. Open [Accept Neon terms](https://vercel.com/kakaiteclimited-3896/~/integrations/accept-terms/neon?source=cli) for team `kakaiteclimited-3896`, then from the repo root:

```bash
vercel link
vercel integration add neon --plan free_v3 -m region=fra1 -m auth=false --name hackstreet-portfolio-pg
```

2. Set the rest of the env on Vercel (`SESSION_SECRET`, Google OAuth, `STAFF_EMAILS`, `PUBLIC_APP_URL`, payments). Production `GOOGLE_REDIRECT_URI` must be `https://hackstreet-portfolio.vercel.app/api/auth/google/callback` and `PUBLIC_APP_URL` must be `https://hackstreet-portfolio.vercel.app`.
3. In Google Cloud, allow both callback URIs: `https://hackstreet-portfolio.vercel.app/api/auth/google/callback` and `http://127.0.0.1:5173/api/auth/google/callback`. Local `.env` should use the localhost URI so sign-in returns to the same origin that stored PKCE state. The callback route hands off to `/auth/google` on the SPA.

On the first serverless cold start after deploy, tracked SQL in `db/migrations/` runs once (`schema_migrations`), and catalog apps seed when the `apps` table is empty. Add new schema changes as `002_…sql`, not by editing `001_init.sql` on a live DB.

### Local API

`npm run dev:api` loads `.env` automatically. Vite proxies `/api` to port 3001.

Local Google sign-in needs `GOOGLE_REDIRECT_URI=http://127.0.0.1:5173/api/auth/google/callback` and `PUBLIC_APP_URL=http://127.0.0.1:5173`.

Set `PAYMENT_PROVIDER=mock` for checkout without Paystack; use `paystack` + `PAYSTACK_SECRET_KEY` in production.

Staff emails in `STAFF_EMAILS` can open `/admin` for app CRUD, payment history, and in-app refunds (reverse funds in Paystack manually).
