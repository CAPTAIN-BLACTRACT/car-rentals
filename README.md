# Rana Car Rental — Serverless Boilerplate

A clean, single-repo boilerplate for a car rental agency built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Zod**. Frontend pages and serverless REST API route handlers deploy together on **Vercel** with zero extra configuration.

## What's Included

- **Public Storefront (`/`)**: Search, category filters, and pickup/return date availability checks.
- **Vehicle Detail & Booking (`/cars/[id]`)**: Specs, live rental estimate, and booking submission with server-side conflict checks and total price calculation.
- **Admin Console (`/admin`)**: KPI overview, reservation status workflow (`pending` → `confirmed` → `completed` / `cancelled`), fleet availability toggles, and add/delete vehicles.
- **Auth Pages (`/login`, `/register`)**: Email/password sign-in and registration backed by `scrypt` password hashing and signed `HttpOnly` HMAC-SHA256 session cookies.
- **Serverless API (`src/app/api/**`)**:
  - `GET /api/health`
  - `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
  - `GET /api/cars`, `POST /api/cars` (query: `?category=&search=&available=true&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`)
  - `GET /api/cars/[id]`, `PATCH /api/cars/[id]`, `DELETE /api/cars/[id]`
  - `GET /api/bookings`, `POST /api/bookings` (query: `?status=&carId=`)
  - `GET /api/bookings/[id]`, `PATCH /api/bookings/[id]`, `DELETE /api/bookings/[id]`
  - `GET /api/admin/stats`

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the storefront and [http://localhost:3000/admin](http://localhost:3000/admin) for the admin console.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `SESSION_SECRET` | Prod | Secret used to sign `HttpOnly` session cookies (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_AGENCY_NAME` | No | Brand name displayed across the app (default: `Rana Car Rental`) |
| `NEXT_PUBLIC_CURRENCY` | No | ISO currency code for formatting (default: `USD`) |
| `SUPABASE_URL` | Prod | Your Supabase project URL (`Project Settings -> API`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Prod | Server-only service role key (never expose to the client) |
| `ADMIN_API_KEY` | No | Optional secret protecting mutating/admin API endpoints via `x-admin-key` or `Authorization: Bearer <key>`. Leave blank for open demo mode. |

## Deploy to Vercel

1. Push this repo to GitHub/GitLab/Bitbucket, or install the Vercel CLI:
   ```bash
   npx vercel
   ```
2. Import the project on Vercel (framework is auto-detected as **Next.js** via `vercel.json`).
3. (Recommended) Add `ADMIN_API_KEY` and any branding env vars in Vercel Project Settings → Environment Variables.
4. Deploy. Every route under `src/app/api/` runs automatically as a serverless function.

## Supabase Setup

[src/lib/store.ts](src/lib/store.ts) automatically uses **Supabase Postgres** whenever `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set (and falls back to in-memory seed data in local dev until you add them).

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste and run `supabase/schema.sql`.
3. Copy your **Project URL** and **service_role** key from **Project Settings → API** into `.env.local` (and Vercel Environment Variables):
   ```env
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```
4. Seed demo users, cars, and bookings:
   ```bash
   npm run db:seed
   ```
5. Check `http://localhost:3000/api/health` — it should return `"storage": "supabase"`.

> **Note:** RLS is enabled on all tables with no public policies so browsers cannot bypass your Next.js API routes. Before taking real customer bookings, consider also upgrading [src/lib/auth.ts](src/lib/auth.ts) / adding payments (e.g., Stripe Checkout).
