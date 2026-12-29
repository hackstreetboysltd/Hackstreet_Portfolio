# Hackstreet Boys Limited

Company site for **Hackstreet Boys Limited**. Home, products, about, and collaborate.

## Run locally

```bash
./start.sh
```

Or:

```bash
npm install
npm run dev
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

The site uses Vercel serverless (`api/`) with Postgres for apps, Google sign-in, Paystack M-Pesa checkout, and `/admin`.

1. Copy `.env.example` to `.env` (and set the same vars on Vercel).
2. `GOOGLE_REDIRECT_URI` must be `https://<host>/api/auth/google/callback` (that route hands off to `/auth/google` on the SPA).
3. Run migrations and seed catalog apps:

```bash
npm run db:migrate
npm run db:seed
```

4. Local dev: in one terminal `npm run dev:api`, in another `npm run dev` (Vite proxies `/api` to port 3001).
5. Set `PAYMENT_PROVIDER=mock` for checkout without Paystack; use `paystack` + `PAYSTACK_SECRET_KEY` in production.
6. Staff emails in `STAFF_EMAILS` can open `/admin` for app CRUD, payment history, and in-app refunds (reverse funds in Paystack manually).
