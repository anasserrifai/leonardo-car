-- LEONARDO CAR — nouveau projet Supabase (à coller dans SQL Editor)
create table if not exists public.leonardo_cars (
  id text primary key,
  name text not null,
  price numeric,
  available boolean not null default true,
  updated_at timestamptz not null default now()
);
create table if not exists public.leonardo_reservations (
  id text primary key,
  nom text not null,
  tel text not null,
  car_id text not null references public.leonardo_cars(id),
  voiture text not null,
  lieu text not null default 'Casablanca',
  debut date not null,
  fin date not null,
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled','done','refused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fin > debut)
);
create index if not exists leonardo_res_car_dates on public.leonardo_reservations(car_id, debut, fin);
alter table public.leonardo_cars enable row level security;
alter table public.leonardo_reservations enable row level security;
-- Aucune policy anon/authenticated: accès uniquement via service_role côté serveur Vercel (/api).
-- Les données existantes (Blob) sont copiées automatiquement au premier appel API après ajout des env vars.

alter table public.leonardo_reservations add column if not exists user_email text;
alter table public.leonardo_reservations add column if not exists user_id text;

-- 2026-12-24: new Supabase projects do NOT auto-grant Data API access.
-- Live error after rotate: 403 / 42501 permission denied for table leonardo_cars
-- (key itself valid: sb_secret apikey-only maps to service_role).
-- Server-only access: grant service_role ONLY (no anon/authenticated).
grant select, insert, update, delete on public.leonardo_cars to service_role;
grant select, insert, update, delete on public.leonardo_reservations to service_role;

-- 2026-12-24 stock par voiture (défaut 1). API fonctionne aussi sans cette colonne (stock dual-write Blob), mais l'ajouter rend Supabase source complète.
alter table public.leonardo_cars add column if not exists stock integer not null default 1 check (stock >= 0);
alter table public.leonardo_reservations add column if not exists email text;
