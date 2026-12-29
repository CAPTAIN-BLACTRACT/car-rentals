# Rana Car Rental — Serverless Boilerplate

A clean, single-repo boilerplate for a car rental agency built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Zod**. Frontend pages and serverless REST API route handlers deploy together on **Vercel** with zero extra configuration.

## What's Included

- **Public Storefront (`/`)**: Search, category filters, and pickup/return date availability checks.
- **Vehicle Detail & Booking (`/cars/[id]`)**: Specs, live rental estimate, and booking submission with server-side conflict checks and total price calculation.
- **Admin Console (`/admin`)**: KPI overview, reservation status workflow (`pending` → `confirmed` → `completed` / `cancelled`), fleet availability toggles, and add/delete vehicles.
- **Serverless API (`src/app/api/**`)**:
  - `GET /api/health`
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
| `NEXT_PUBLIC_AGENCY_NAME` | No | Brand name displayed across the app (default: `Rana Car Rental`) |
| `NEXT_PUBLIC_CURRENCY` | No | ISO currency code for formatting (default: `USD`) |
| `ADMIN_API_KEY` | No | Optional secret protecting mutating/admin API endpoints via `x-admin-key` or `Authorization: Bearer <key>`. Leave blank for open demo mode. |
| `DATABASE_URL` | No | Connection string placeholder when replacing the in-memory store with a database. |

## Deploy to Vercel

1. Push this repo to GitHub/GitLab/Bitbucket, or install the Vercel CLI:
   ```bash
   npx vercel
   ```
2. Import the project on Vercel (framework is auto-detected as **Next.js** via `vercel.json`).
3. (Recommended) Add `ADMIN_API_KEY` and any branding env vars in Vercel Project Settings → Environment Variables.
4. Deploy. Every route under `src/app/api/` runs automatically as a serverless function.

## Moving to a Real Database

All data access is isolated in **`src/lib/store.ts`**. Currently it uses a seeded in-memory store (attached to `globalThis`), which is great for zero-setup demos but **will reset on serverless cold starts / scale-out**.

To make data durable in production:

1. Provision a serverless-friendly database such as **Neon Postgres**, **Supabase**, or **Turso**.
2. Set `DATABASE_URL` in `.env.local` and Vercel env vars.
3. Replace the implementations inside `src/lib/store.ts` with Drizzle/Prisma/SQL queries while keeping the exported function signatures unchanged.
4. Before taking real customer bookings, also replace the optional `ADMIN_API_KEY` header check in `src/lib/auth.ts` with full user authentication (e.g., Auth.js, Clerk, or Supabase Auth) and wire up payments (e.g., Stripe Checkout).
