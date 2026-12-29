-- Rana Car Rental — Supabase Postgres Schema
-- Run this in your Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. Users (customers & admins)
create table if not exists public.users (
  id text primary key,
  name text not null,
  email text not null,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists users_email_lower_idx
  on public.users (lower(email));

-- 2. Fleet vehicles
create table if not exists public.cars (
  id text primary key,
  name text not null,
  brand text not null,
  model text not null,
  year integer not null check (year >= 1995),
  category text not null check (category in ('Economy', 'Sedan', 'SUV', 'Luxury', 'Van')),
  daily_rate numeric(10, 2) not null check (daily_rate > 0),
  seats integer not null check (seats between 2 and 15),
  transmission text not null check (transmission in ('Automatic', 'Manual')),
  fuel_type text not null check (fuel_type in ('Petrol', 'Diesel', 'Hybrid', 'Electric')),
  plate_number text not null,
  location text not null,
  available boolean not null default true,
  accent_color text not null default '#2563eb',
  features text[] not null default '{}',
  created_at timestamptz not null default now()
);

create unique index if not exists cars_plate_number_lower_idx
  on public.cars (lower(plate_number));

create index if not exists cars_category_idx on public.cars (category);
create index if not exists cars_available_idx on public.cars (available);

-- 3. Bookings / reservations
create table if not exists public.bookings (
  id text primary key,
  car_id text not null references public.cars(id) on delete cascade,
  car_name text not null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  pickup_location text not null,
  start_date date not null,
  end_date date not null,
  total_days integer not null check (total_days >= 1),
  daily_rate numeric(10, 2) not null check (daily_rate > 0),
  total_price numeric(12, 2) not null check (total_price >= 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  constraint bookings_valid_date_range check (end_date > start_date)
);

create index if not exists bookings_car_dates_idx
  on public.bookings (car_id, start_date, end_date);

create index if not exists bookings_status_idx on public.bookings (status);

-- Lock down direct browser/anon access by default.
-- All reads/writes go through Next.js API routes using SUPABASE_SERVICE_ROLE_KEY.
alter table public.users enable row level security;
alter table public.cars enable row level security;
alter table public.bookings enable row level security;

-- Ensure the service_role API key can read/write these tables.
grant usage on schema public to service_role;
grant all privileges on table public.users, public.cars, public.bookings to service_role;
