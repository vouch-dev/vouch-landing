-- Phase 7: Supabase schema for Vouch (Postgres + Row Level Security).
-- Run this in the Supabase SQL editor or via the Supabase CLI.
-- Secrets are never stored here; only public anon keys live in the app.

create extension if not exists "pgcrypto";

create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists sellers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles (id) on delete set null,
  handle text not null unique,
  category text not null,
  tier text not null default 'unverified'
    check (tier in ('unverified', 'verified', 'bronze', 'silver', 'gold')),
  confirmed_deliveries integer not null default 0,
  independent_share numeric not null default 0,
  dispute_rate numeric not null default 0,
  open_disputes integer not null default 0,
  active_since date not null default current_date,
  status text not null default 'active'
    check (status in ('active', 'dispute_open', 'suspended')),
  created_at timestamptz not null default now()
);

create table if not exists confirmations (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers (id) on delete cascade,
  buyer_id uuid not null references profiles (id) on delete cascade,
  order_ref text not null,
  amount numeric not null,
  tracking_ref text,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'issue')),
  created_at timestamptz not null default now()
);

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers (id) on delete cascade,
  reporter_id uuid not null references profiles (id) on delete cascade,
  status text not null default 'submitted',
  transaction_ref text,
  amount numeric,
  happened_at date,
  description text,
  reply_due_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles (id) on delete cascade,
  seller_id uuid references sellers (id) on delete set null,
  lane text not null check (lane in ('discussion', 'verified')),
  category text,
  type text,
  body text not null,
  helpful integer not null default 0,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table sellers enable row level security;
alter table confirmations enable row level security;
alter table reports enable row level security;
alter table posts enable row level security;

-- profiles
drop policy if exists "profiles readable by everyone" on profiles;
create policy "profiles readable by everyone" on profiles for select using (true);
drop policy if exists "users insert own profile" on profiles;
create policy "users insert own profile" on profiles for insert with check (auth.uid() = id);
drop policy if exists "users update own profile" on profiles;
create policy "users update own profile" on profiles for update using (auth.uid() = id);

-- sellers
drop policy if exists "sellers readable by everyone" on sellers;
create policy "sellers readable by everyone" on sellers for select using (true);
drop policy if exists "owners insert sellers" on sellers;
create policy "owners insert sellers" on sellers for insert with check (auth.uid() = owner_id);
drop policy if exists "owners update sellers" on sellers;
create policy "owners update sellers" on sellers for update using (auth.uid() = owner_id);

-- confirmations
drop policy if exists "confirmations readable by buyer or seller owner" on confirmations;
create policy "confirmations readable by buyer or seller owner" on confirmations
  for select using (
    auth.uid() = buyer_id
    or auth.uid() in (select owner_id from sellers where id = seller_id)
  );
drop policy if exists "seller owners insert confirmations" on confirmations;
create policy "seller owners insert confirmations" on confirmations
  for insert with check (
    auth.uid() in (select owner_id from sellers where id = seller_id)
  );
drop policy if exists "buyers update own confirmation" on confirmations;
create policy "buyers update own confirmation" on confirmations
  for update using (auth.uid() = buyer_id);

-- reports
drop policy if exists "reports readable by reporter or seller owner" on reports;
create policy "reports readable by reporter or seller owner" on reports
  for select using (
    auth.uid() = reporter_id
    or auth.uid() in (select owner_id from sellers where id = seller_id)
  );
drop policy if exists "signed in users insert reports" on reports;
create policy "signed in users insert reports" on reports
  for insert with check (auth.uid() = reporter_id);
drop policy if exists "seller owners update reports" on reports;
create policy "seller owners update reports" on reports
  for update using (
    auth.uid() in (select owner_id from sellers where id = seller_id)
  );

-- posts
drop policy if exists "posts readable by everyone" on posts;
create policy "posts readable by everyone" on posts for select using (true);
drop policy if exists "signed in users insert posts" on posts;
create policy "signed in users insert posts" on posts
  for insert with check (auth.uid() = author_id);
drop policy if exists "authors update posts" on posts;
create policy "authors update posts" on posts
  for update using (auth.uid() = author_id);
drop policy if exists "authors delete posts" on posts;
create policy "authors delete posts" on posts
  for delete using (auth.uid() = author_id);

-- Sample sellers (ownerless, read-only under RLS).
insert into sellers (handle, category, tier, confirmed_deliveries, independent_share, dispute_rate, open_disputes, active_since, status)
values
  ('loomandlane', 'Fashion', 'gold', 214, 86, 1.4, 0, '2024-01-15', 'active'),
  ('pixelbazaar.in', 'Electronics', 'silver', 97, 72, 2.1, 1, '2024-05-02', 'active'),
  ('glowshelf.co', 'Beauty', 'verified', 41, 60, 4.8, 1, '2024-09-10', 'dispute_open')
on conflict (handle) do nothing;