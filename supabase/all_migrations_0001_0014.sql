-- ============================================================
-- Vouch: combined migrations 0001 through 0014
-- Run this whole file once in the Supabase SQL editor.
-- ============================================================


-- ============================================================
-- FILE: 0001_init.sql
-- ============================================================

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

-- ============================================================
-- FILE: 0002_phase8_confirmations_reports_audit.sql
-- ============================================================

-- Phase 8: real confirmations, reports, replies and audit log.

alter table confirmations
  add column if not exists token uuid not null default gen_random_uuid();

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'confirmations_seller_order_unique'
  ) then
    alter table confirmations
      add constraint confirmations_seller_order_unique unique (seller_id, order_ref);
  end if;
end $$;

alter table confirmations
  add constraint confirmations_token_unique unique (token);

alter table reports
  alter column transaction_ref set not null;

create table if not exists report_replies (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles (id) on delete set null,
  action text not null,
  target text not null,
  reason text,
  created_at timestamptz not null default now()
);

alter table report_replies enable row level security;
alter table audit_log enable row level security;

drop policy if exists "replies readable by reporter or seller owner" on report_replies;
create policy "replies readable by reporter or seller owner" on report_replies
  for select using (
    auth.uid() in (
      select reporter_id from reports where id = report_id
      union
      select owner_id from sellers where id = (select seller_id from reports where id = report_id)
    )
  );

drop policy if exists "seller owners insert replies" on report_replies;
create policy "seller owners insert replies" on report_replies
  for insert with check (
    auth.uid() in (select owner_id from sellers where id = (select seller_id from reports where id = report_id))
    and auth.uid() = author_id
  );

drop policy if exists "audit readable by staff" on audit_log;
create policy "audit readable by staff" on audit_log
  for select using (
    auth.uid() in (select id from profiles where role = 'admin')
  );

drop policy if exists "staff insert audit" on audit_log;
create policy "staff insert audit" on audit_log
  for insert with check (
    auth.uid() in (select id from profiles where role = 'admin')
  );

-- ============================================================
-- FILE: 0003_phase9_community.sql
-- ============================================================

-- Phase 9: community posts, replies, helpful votes, reports and moderation.

create table if not exists post_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  body text not null,
  is_seller_reply boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists post_helpful (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table if not exists post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  reporter_id uuid not null references profiles (id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists moderation_queue (
  id uuid primary key default gen_random_uuid(),
  target_type text not null,
  target_id uuid not null,
  status text not null default 'open',
  notes text,
  created_at timestamptz not null default now()
);

alter table post_replies enable row level security;
alter table post_helpful enable row level security;
alter table post_reports enable row level security;
alter table moderation_queue enable row level security;

drop policy if exists "replies readable by everyone" on post_replies;
create policy "replies readable by everyone" on post_replies for select using (true);
drop policy if exists "signed in users insert replies" on post_replies;
create policy "signed in users insert replies" on post_replies for insert with check (auth.uid() = author_id);

drop policy if exists "helpful readable by everyone" on post_helpful;
create policy "helpful readable by everyone" on post_helpful for select using (true);
drop policy if exists "signed in users vote helpful" on post_helpful;
create policy "signed in users vote helpful" on post_helpful for insert with check (auth.uid() = user_id);
drop policy if exists "users remove own helpful vote" on post_helpful;
create policy "users remove own helpful vote" on post_helpful for delete using (auth.uid() = user_id);

drop policy if exists "signed in users report posts" on post_reports;
create policy "signed in users report posts" on post_reports for insert with check (auth.uid() = reporter_id);

drop policy if exists "staff read moderation queue" on moderation_queue;
create policy "staff read moderation queue" on moderation_queue for select using (
  auth.uid() in (select id from profiles where role = 'admin')
);

-- ============================================================
-- FILE: 0004_phase9_5_auth.sql
-- ============================================================

-- Phase 9.5: pilot invites and consent tracking.

alter table profiles
  add column if not exists consented_at timestamptz;

create table if not exists invites (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role text not null default 'buyer' check (role in ('buyer', 'seller')),
  created_by uuid references profiles (id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

alter table invites enable row level security;

drop policy if exists "admins manage invites" on invites;
create policy "admins manage invites" on invites
  for all using (
    auth.uid() in (select id from profiles where role = 'admin')
  ) with check (
    auth.uid() in (select id from profiles where role = 'admin')
  );

drop policy if exists "anyone can read own invite by email" on invites;
create policy "anyone can read own invite by email" on invites
  for select using (true);

-- ============================================================
-- FILE: 0005_phase9_5_seller_profile.sql
-- ============================================================

-- Phase 9.5: seller profile and payment identifiers.

alter table sellers
  add column if not exists display_name text,
  add column if not exists city text,
  add column if not exists bio text,
  add column if not exists shop_link text;

create table if not exists payment_identifiers (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers (id) on delete cascade,
  kind text not null check (kind in ('upi', 'phone')),
  masked_value text not null,
  value_hash text not null,
  created_at timestamptz not null default now()
);

alter table payment_identifiers enable row level security;

drop policy if exists "owners manage payment identifiers" on payment_identifiers;
create policy "owners manage payment identifiers" on payment_identifiers
  for all using (
    auth.uid() in (select owner_id from sellers where id = seller_id)
  ) with check (
    auth.uid() in (select owner_id from sellers where id = seller_id)
  );

-- ============================================================
-- FILE: 0006_phase9_5_verification.sql
-- ============================================================

-- Phase 9.5: manual seller verification (video call + payment-name match).

create table if not exists seller_verifications (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers (id) on delete cascade,
  status text not null default 'not_started'
    check (status in ('not_started', 'video_call_scheduled', 'verified', 'rejected')),
  notes text,
  scheduled_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'seller_verifications_seller_id_key' and conrelid = 'public.seller_verifications'::regclass
  ) then
    alter table public.seller_verifications add constraint seller_verifications_seller_id_key unique (seller_id);
  end if;
exception when others then null;
end $$;

alter table seller_verifications enable row level security;

drop policy if exists "owners read own verification" on seller_verifications;
create policy "owners read own verification" on seller_verifications
  for select using (
    auth.uid() in (select owner_id from sellers where id = seller_id)
    or auth.uid() in (select id from profiles where role = 'admin')
  );

drop policy if exists "owners insert own verification" on seller_verifications;
create policy "owners insert own verification" on seller_verifications
  for insert with check (
    auth.uid() in (select owner_id from sellers where id = seller_id)
  );

drop policy if exists "admins update verification" on seller_verifications;
create policy "admins update verification" on seller_verifications
  for update using (
    auth.uid() in (select id from profiles where role = 'admin')
  );

-- ============================================================
-- FILE: 0007_phase9_5_confirmations.sql
-- ============================================================

-- Phase 9.5: single-use confirmation links with expiry.

alter table confirmations
  add column if not exists courier text,
  add column if not exists buyer_contact text,
  add column if not exists expires_at timestamptz,
  add column if not exists invited boolean not null default true,
  add column if not exists tracking_checked boolean not null default false,
  add column if not exists tracking_checked_by uuid references profiles (id) on delete set null,
  add column if not exists tracking_checked_at timestamptz;

-- allow anonymous confirmation submissions by making buyer_id optional
alter table confirmations
  alter column buyer_id drop not null;

-- allow disputes opened by a confirmation without a signed-in reporter
alter table reports
  alter column reporter_id drop not null;

-- ============================================================
-- FILE: 0008_phase9_5_reports.sql
-- ============================================================

-- Phase 9.5: report filing evidence and payment proof fields.

alter table reports
  add column if not exists happened_at date,
  add column if not exists evidence_count integer not null default 0;

create table if not exists report_evidence (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports (id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes integer,
  created_at timestamptz not null default now()
);

alter table report_evidence enable row level security;

drop policy if exists "evidence readable by reporter or seller owner or admin" on report_evidence;
create policy "evidence readable by reporter or seller owner or admin" on report_evidence
  for select using (
    auth.uid() in (select reporter_id from reports where id = report_id)
    or auth.uid() in (select owner_id from sellers where id = (select seller_id from reports where id = report_id))
    or auth.uid() in (select id from profiles where role = 'admin')
  );

drop policy if exists "reporter inserts evidence" on report_evidence;
create policy "reporter inserts evidence" on report_evidence
  for insert with check (
    auth.uid() in (select reporter_id from reports where id = report_id)
  );

-- Private storage bucket for evidence (create in Supabase dashboard or via SQL).
insert into storage.buckets (id, name, public)
values ('evidence', 'evidence', false)
on conflict (id) do nothing;

-- ============================================================
-- FILE: 0009_phase9_5_account.sql
-- ============================================================

-- Phase 9.5: account export and deletion request.

alter table profiles
  add column if not exists deletion_requested_at timestamptz,
  add column if not exists deleted_at timestamptz;

-- ============================================================
-- FILE: 0010_part1_payment_hashing.sql
-- ============================================================

-- Part 1: save seller profile and payment identifiers with server-side HMAC hashing.
-- Apply in Supabase SQL Editor (or via Supabase CLI) to the public schema.
--
-- After applying, set the hashing secret once (do not commit the value):
--   insert into public.app_secrets (name, value)
--   values ('payment_hash_secret', '<long random string>')
--   on conflict (name) do update set value = excluded.value, updated_at = now();

-- Protected store for server-side secrets. No RLS policies => no client access.
create table if not exists public.app_secrets (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.app_secrets enable row level security;

-- Service role (server-side only) may manage secrets for setup/testing.
grant select, insert, update, delete on public.app_secrets to service_role;

-- Internal helper: readable only inside SECURITY DEFINER functions.
create or replace function public.get_secret(p_name text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_value text;
begin
  select value into v_value from public.app_secrets where name = p_name;
  return v_value;
end;
$$;

revoke all on function public.get_secret(text) from public;
revoke all on function public.get_secret(text) from anon;
revoke all on function public.get_secret(text) from authenticated;
grant execute on function public.get_secret(text) to service_role;

-- Server-side HMAC hashing + insert. Only the seller owner may call.
create or replace function public.add_payment_identifier(
  p_seller_id uuid,
  p_kind text,
  p_value text
)
returns table (id uuid, kind text, masked_value text, created_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_owner uuid;
  v_secret text;
  v_norm text;
  v_hash text;
  v_masked text;
  v_atpos int;
  v_digits text;
  v_new_id uuid;
  v_created_at timestamptz;
begin
  select owner_id into v_owner from public.sellers where public.sellers.id = p_seller_id;
  if v_owner is null or v_owner <> auth.uid() then
    raise exception 'Not allowed to manage this seller.';
  end if;

  if p_kind not in ('upi', 'phone') then
    raise exception 'Invalid payment identifier kind.';
  end if;
  if p_value is null or trim(p_value) = '' then
    raise exception 'Value is required.';
  end if;

  v_secret := public.get_secret('payment_hash_secret');
  if v_secret is null then
    raise exception 'Payment hash secret is not configured.';
  end if;

  v_norm := lower(trim(p_value));
  v_hash := encode(hmac(v_norm::bytea, v_secret::bytea, 'sha256'::text), 'hex');

  if p_kind = 'upi' then
    v_atpos := position('@' in v_norm);
    if v_atpos > 2 then
      v_masked := substr(v_norm, 1, 2) || '***' || substr(v_norm, v_atpos);
    else
      v_masked := '***';
    end if;
  else
    v_digits := regexp_replace(v_norm, '[^0-9]', '', 'g');
    if length(v_digits) >= 4 then
      v_masked := '+91 ***** ' || right(v_digits, 4);
    else
      v_masked := '***';
    end if;
  end if;

  v_new_id := gen_random_uuid();
  insert into public.payment_identifiers (id, seller_id, kind, masked_value, value_hash)
    values (v_new_id, p_seller_id, p_kind, v_masked, v_hash);

  select public.payment_identifiers.created_at into v_created_at
    from public.payment_identifiers
   where public.payment_identifiers.id = v_new_id;

  return query
    select v_new_id as id, p_kind as kind, v_masked as masked_value, v_created_at as created_at;
end;
$$;

grant execute on function public.add_payment_identifier(uuid, text, text) to authenticated;
grant execute on function public.add_payment_identifier(uuid, text, text) to service_role;

-- Server-side match check. Returns boolean only; never exposes hashes.
create or replace function public.match_payment_identifier(p_seller_id uuid, p_value text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_secret text;
  v_norm text;
  v_hash text;
  v_count int;
begin
  if p_value is null or trim(p_value) = '' then
    return false;
  end if;

  v_secret := public.get_secret('payment_hash_secret');
  if v_secret is null then
    return false;
  end if;

  v_norm := lower(trim(p_value));
  v_hash := encode(hmac(v_norm::bytea, v_secret::bytea, 'sha256'::text), 'hex');

  select count(*) into v_count
    from public.payment_identifiers
   where seller_id = p_seller_id
     and value_hash = v_hash;

  return v_count > 0;
end;
$$;

grant execute on function public.match_payment_identifier(uuid, text) to authenticated;

-- Ensure RLS stays on and policies are idempotent (owners manage their rows).
alter table public.payment_identifiers enable row level security;

drop policy if exists "owners manage payment identifiers" on public.payment_identifiers;
create policy "owners manage payment identifiers" on public.payment_identifiers
  for all using (
    auth.uid() in (select owner_id from public.sellers where id = seller_id)
  ) with check (
    auth.uid() in (select owner_id from public.sellers where id = seller_id)
  );

-- Sellers: owners update their own row; everyone reads. (idempotent)
alter table public.sellers enable row level security;

drop policy if exists "sellers readable by everyone" on public.sellers;
create policy "sellers readable by everyone" on public.sellers for select using (true);

drop policy if exists "owners update sellers" on public.sellers;
create policy "owners update sellers" on public.sellers
  for update using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);


-- ============================================================
-- FILE: 0011_part2_delivery_confirmations.sql
-- ============================================================

-- Part 2: single-use, expiring delivery confirmations with token hash only.

alter table public.confirmations
  add column if not exists token_hash text,
  add column if not exists invited boolean not null default true,
  add column if not exists tracking_checked boolean not null default false,
  add column if not exists tracking_checked_by uuid references public.profiles (id) on delete set null,
  add column if not exists tracking_checked_at timestamptz,
  add column if not exists submitted_at timestamptz,
  add column if not exists expires_at timestamptz default (now() + interval '7 days'),
  add column if not exists courier text,
  add column if not exists buyer_contact text,
  add column if not exists tracking_ref text;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'confirmations' and column_name = 'token'
  ) then
    update public.confirmations
      set token_hash = encode(hmac(token::text::bytea, public.get_secret('payment_hash_secret')::bytea, 'sha256'::text), 'hex')
      where token_hash is null;
  end if;
end $$;

alter table public.confirmations drop constraint if exists confirmations_token_unique;
alter table public.confirmations drop column if exists token;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'confirmations_token_hash_unique'
  ) then
    alter table public.confirmations
      add constraint confirmations_token_hash_unique unique (token_hash);
  end if;
end $$;

alter table public.confirmations enable row level security;

drop policy if exists "confirmations readable by buyer or seller owner" on public.confirmations;
create policy "confirmations readable by buyer or seller owner" on public.confirmations
  for select using (
    auth.uid() = buyer_id
    or auth.uid() in (select owner_id from public.sellers where id = seller_id)
  );

drop policy if exists "seller owners insert confirmations" on public.confirmations;
create policy "seller owners insert confirmations" on public.confirmations
  for insert with check (
    auth.uid() in (select owner_id from public.sellers where id = seller_id)
  );

create or replace function public.create_confirmation(
  p_seller_id uuid,
  p_order_ref text,
  p_amount numeric,
  p_buyer_id uuid default null,
  p_courier text default null,
  p_buyer_contact text default null,
  p_tracking_ref text default null,
  p_expires_in_hours int default 168,
  p_invited boolean default true
)
returns table (id uuid, token text, seller_id uuid, buyer_id uuid, order_ref text, amount numeric, courier text, buyer_contact text, tracking_ref text, status text, created_at timestamptz, expires_at timestamptz, invited boolean, tracking_checked boolean)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_owner uuid;
  v_secret text;
  v_token text;
  v_hash text;
  v_expires timestamptz;
  v_id uuid;
begin
  select owner_id into v_owner from public.sellers where public.sellers.id = p_seller_id;
  if v_owner is null or v_owner <> auth.uid() then
    raise exception 'Not allowed to create this confirmation.';
  end if;
  if p_buyer_id is not null and p_buyer_id = v_owner then
    raise exception 'Seller cannot confirm own order.';
  end if;

  v_secret := public.get_secret('payment_hash_secret');
  if v_secret is null then
    raise exception 'Confirmation token secret is not configured.';
  end if;

  v_token := encode(gen_random_bytes(32), 'hex');
  v_hash := encode(hmac(v_token::bytea, v_secret::bytea, 'sha256'::text), 'hex');
  v_expires := now() + (coalesce(p_expires_in_hours, 168) * interval '1 hour');

  insert into public.confirmations (
    seller_id, buyer_id, order_ref, amount, courier, buyer_contact, tracking_ref,
    status, expires_at, invited, token_hash
  ) values (
    p_seller_id, p_buyer_id, p_order_ref, p_amount, p_courier, p_buyer_contact, p_tracking_ref,
    'pending', v_expires, coalesce(p_invited, true), v_hash
  ) returning public.confirmations.id into v_id;

  return query
    select c.id, v_token, c.seller_id, c.buyer_id, c.order_ref, c.amount, c.courier, c.buyer_contact,
           c.tracking_ref, c.status, c.created_at, c.expires_at, c.invited, c.tracking_checked
      from public.confirmations c
     where c.id = v_id;
end;
$$;

grant execute on function public.create_confirmation(uuid, text, numeric, uuid, text, text, text, int, boolean) to authenticated;

create or replace function public.get_confirmation_by_token(p_token text)
returns table (id uuid, token text, seller_id uuid, buyer_id uuid, order_ref text, amount numeric, tracking_ref text, courier text, buyer_contact text, status text, created_at timestamptz, expires_at timestamptz, invited boolean, tracking_checked boolean)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_secret text;
  v_hash text;
begin
  v_secret := public.get_secret('payment_hash_secret');
  if v_secret is null then
    return;
  end if;
  v_hash := encode(hmac(p_token::bytea, v_secret::bytea, 'sha256'::text), 'hex');
  return query
    select c.id, p_token, c.seller_id, c.buyer_id, c.order_ref, c.amount, c.tracking_ref, c.courier,
           c.buyer_contact, c.status, c.created_at, c.expires_at, c.invited, c.tracking_checked
      from public.confirmations c
     where c.token_hash = v_hash;
end;
$$;

grant execute on function public.get_confirmation_by_token(text) to anon;
grant execute on function public.get_confirmation_by_token(text) to authenticated;

create or replace function public.submit_confirmation(p_token text, p_status text, p_submitter_id uuid default null)
returns table (id uuid, token text, seller_id uuid, status text, ok boolean)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_secret text;
  v_hash text;
  v_conf public.confirmations%rowtype;
  v_owner uuid;
  v_next text;
begin
  v_secret := public.get_secret('payment_hash_secret');
  if v_secret is null then
    return query select null::uuid, p_token, null::uuid, 'not_found'::text, false;
    return;
  end if;
  v_hash := encode(hmac(p_token::bytea, v_secret::bytea, 'sha256'::text), 'hex');

  select * into v_conf from public.confirmations where token_hash = v_hash;
  if not found then
    return query select null::uuid, p_token, null::uuid, 'not_found'::text, false;
    return;
  end if;

  if v_conf.expires_at is not null and v_conf.expires_at < now() then
    return query select v_conf.id, p_token, v_conf.seller_id, 'expired'::text, false;
    return;
  end if;

  if v_conf.status <> 'pending' then
    return query select v_conf.id, p_token, v_conf.seller_id, 'already_submitted'::text, false;
    return;
  end if;

  select owner_id into v_owner from public.sellers where public.sellers.id = v_conf.seller_id;
  if v_conf.buyer_id is not null and v_conf.buyer_id = v_owner then
    return query select v_conf.id, p_token, v_conf.seller_id, 'self_confirm_blocked'::text, false;
    return;
  end if;
  if p_submitter_id is not null and p_submitter_id = v_owner then
    return query select v_conf.id, p_token, v_conf.seller_id, 'self_confirm_blocked'::text, false;
    return;
  end if;

  v_next := case
    when lower(coalesce(p_status, '')) in ('received', 'ok', 'confirmed') then 'confirmed'
    else 'issue'
  end;

  update public.confirmations
    set status = v_next, submitted_at = now()
    where public.confirmations.id = v_conf.id and public.confirmations.status = 'pending'
    returning * into v_conf;

  if not found then
    return query select v_conf.id, p_token, v_conf.seller_id, 'already_submitted'::text, false;
    return;
  end if;

  if v_next = 'issue' then
    insert into public.reports (seller_id, reporter_id, transaction_ref, amount, description, status, reply_due_at)
    values (v_conf.seller_id, null, coalesce(v_conf.tracking_ref, v_conf.order_ref), v_conf.amount,
            'Confirmation answer: ' || coalesce(p_status, 'problem') || '.', 'awaiting_reply',
            now() + interval '72 hours');
  end if;

  return query select v_conf.id, p_token, v_conf.seller_id, v_conf.status, true;
end;
$$;

grant execute on function public.submit_confirmation(text, text, uuid) to anon;
grant execute on function public.submit_confirmation(text, text, uuid) to authenticated;

create or replace function public.mark_confirmation_tracking_checked(p_confirmation_id uuid, p_by uuid default null)
returns table (id uuid, tracking_checked boolean, tracking_checked_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_new_id uuid;
  v_checked boolean;
  v_checked_at timestamptz;
begin
     if p_by is null or p_by not in (select public.profiles.id from public.profiles where role = 'admin') then
    raise exception 'Only staff can mark courier checks.';
  end if;
  update public.confirmations
     set tracking_checked = true,
         tracking_checked_by = p_by,
         tracking_checked_at = now()
   where public.confirmations.id = p_confirmation_id;

  select public.confirmations.id, public.confirmations.tracking_checked, public.confirmations.tracking_checked_at
    into v_new_id, v_checked, v_checked_at
    from public.confirmations
   where public.confirmations.id = p_confirmation_id;

  return query
    select v_new_id as id, v_checked as tracking_checked, v_checked_at as tracking_checked_at;
end;
$$;

grant execute on function public.mark_confirmation_tracking_checked(uuid, uuid) to authenticated;


-- ============================================================
-- FILE: 0012_part3_reports_evidence.sql
-- ============================================================

-- Part 3: reports, private evidence and appeals.

alter table public.reports
  add column if not exists decided_by uuid references public.profiles (id) on delete set null,
  add column if not exists decided_at timestamptz,
  add column if not exists appeal_text text,
  add column if not exists appealed_at timestamptz,
  add column if not exists appeal_decision text,
  add column if not exists appeal_decided_by uuid references public.profiles (id) on delete set null,
  add column if not exists appeal_decided_at timestamptz,
  add column if not exists payment_identifier_matched boolean not null default false;

-- Evidence table (idempotent).
create table if not exists public.report_evidence (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes integer,
  created_at timestamptz not null default now()
);

alter table public.report_evidence enable row level security;

-- Evidence visible only to reporter and admins (not seller owner).
drop policy if exists "evidence readable by reporter or seller owner or admin" on public.report_evidence;
drop policy if exists "evidence readable by reporter or admin" on public.report_evidence;
create policy "evidence readable by reporter or admin" on public.report_evidence
  for select using (
    auth.uid() in (select reporter_id from public.reports where id = report_id)
    or auth.uid() in (select id from public.profiles where role = 'admin')
  );

drop policy if exists "reporter inserts evidence" on public.report_evidence;
create policy "reporter inserts evidence" on public.report_evidence
  for insert with check (
    auth.uid() in (select reporter_id from public.reports where id = report_id)
  );

-- Private bucket.
insert into storage.buckets (id, name, public)
values ('evidence', 'evidence', false)
on conflict (id) do nothing;

-- Storage object policies: reporter can upload to their report folder; reporter/admin can read.
drop policy if exists "evidence objects readable by reporter or admin" on storage.objects;
create policy "evidence objects readable by reporter or admin" on storage.objects
  for select using (
    bucket_id = 'evidence'
    and (
      auth.uid() in (select reporter_id from public.reports where id::text = (storage.foldername(name))[1])
      or auth.uid() in (select id from public.profiles where role = 'admin')
    )
  );

drop policy if exists "evidence objects insertable by reporter" on storage.objects;
create policy "evidence objects insertable by reporter" on storage.objects
  for insert with check (
    bucket_id = 'evidence'
    and auth.uid() in (select reporter_id from public.reports where id::text = (storage.foldername(name))[1])
  );

-- Reports RLS.
alter table public.reports enable row level security;

drop policy if exists "reports readable by reporter or seller owner" on public.reports;
drop policy if exists "reports readable by reporter or seller owner or admin" on public.reports;
create policy "reports readable by reporter or seller owner or admin" on public.reports
  for select using (
    auth.uid() = reporter_id
    or auth.uid() in (select owner_id from public.sellers where id = seller_id)
    or auth.uid() in (select id from public.profiles where role = 'admin')
  );

-- Public count of open disputes is provided via a security-definer function.
create or replace function public.count_open_reports(p_seller_id uuid)
returns integer
language sql
security definer
set search_path = public, extensions
as $$
  select count(*)::int from public.reports
  where seller_id = p_seller_id
    and status not in ('resolved', 'dismissed', 'confirmed');
$$;

grant execute on function public.count_open_reports(uuid) to anon;
grant execute on function public.count_open_reports(uuid) to authenticated;


-- ============================================================
-- FILE: 0013_part4_admin_audit.sql
-- ============================================================

-- Part 4: admin and community actions persisted with audit logging.

alter table public.moderation_queue enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists "staff update moderation queue" on public.moderation_queue;
create policy "staff update moderation queue" on public.moderation_queue
  for update using (
    auth.uid() in (select id from public.profiles where role = 'admin')
  ) with check (
    auth.uid() in (select id from public.profiles where role = 'admin')
  );

drop policy if exists "staff insert audit" on public.audit_log;
create policy "staff insert audit" on public.audit_log
  for insert with check (
    auth.uid() in (select id from public.profiles where role = 'admin')
  );

drop policy if exists "staff read audit" on public.audit_log;
create policy "staff read audit" on public.audit_log
  for select using (
    auth.uid() in (select id from public.profiles where role = 'admin')
  );

-- Admins can update reports (decisions, appeals).
drop policy if exists "admins update reports" on public.reports;
create policy "admins update reports" on public.reports
  for update using (
    auth.uid() in (select id from public.profiles where role = 'admin')
  ) with check (
    auth.uid() in (select id from public.profiles where role = 'admin')
  );

drop policy if exists "reporters update own report" on public.reports;
create policy "reporters update own report" on public.reports
  for update using (
    auth.uid() = reporter_id
  ) with check (
    auth.uid() = reporter_id
  );

-- Seller verification updates by staff.
alter table public.seller_verifications enable row level security;

drop policy if exists "staff manage verifications" on public.seller_verifications;
create policy "staff manage verifications" on public.seller_verifications
  for all using (
    auth.uid() in (select id from public.profiles where role = 'admin')
  ) with check (
    auth.uid() in (select id from public.profiles where role = 'admin')
  );


-- ============================================================
-- FILE: 0014_part0_auth.sql
-- ============================================================

-- Part 0: real magic-link auth with buyer, seller and admin roles.
-- Apply in Supabase SQL Editor (or via Supabase CLI) to the public schema.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  display_name text,
  consented_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Self-heal columns that older migrations may not have added.
alter table public.profiles add column if not exists consented_at timestamptz;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

create table if not exists public.invites (
  email text primary key,
  role text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- Self-heal columns that out-of-order or partial migrations may have missed.
alter table public.invites add column if not exists email text;
alter table public.invites add column if not exists role text not null default 'buyer';
alter table public.invites add column if not exists used_at timestamptz;
alter table public.invites add column if not exists created_at timestamptz not null default now();
alter table public.invites add column if not exists created_by uuid references public.profiles(id) on delete set null;
alter table public.invites add column if not exists id uuid default gen_random_uuid();

-- Widen the role check so admin invites are allowed.
alter table public.invites drop constraint if exists invites_role_check;
alter table public.invites add constraint invites_role_check check (role in ('buyer', 'seller', 'admin'));

-- Ensure email is populated and unique where missing.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'invites_email_key' and conrelid = 'public.invites'::regclass) then
    alter table public.invites add constraint invites_email_key unique (email);
  end if;
exception when others then null;
end $$;

alter table public.profiles enable row level security;
alter table public.invites enable row level security;

-- No client inserts into profiles; the trigger creates them.
drop policy if exists "profiles no client insert" on public.profiles;
create policy "profiles no client insert"
on public.profiles
for insert
with check (false);

-- Users read only their own profile. Admins read all.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

drop policy if exists "profiles select" on public.profiles;
create policy "profiles select"
on public.profiles
for select
using (auth.uid() = id or public.is_admin());

-- Users update their own profile but cannot change role.
drop policy if exists "profiles update" on public.profiles;
create policy "profiles update"
on public.profiles
for update
using (auth.uid() = id or public.is_admin())
with check (
  public.is_admin()
  or (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()))
);

-- Invites are managed only in the database (service role / dashboard).
drop policy if exists "invites no client access" on public.invites;
create policy "invites no client access"
on public.invites
for all
using (false)
with check (false);

-- Server-side invite lookup without exposing the table.
create or replace function public.check_invite(p_email text)
returns table(role text, used_at timestamptz)
language sql
security definer
set search_path = public, extensions
as $$
  select i.role, i.used_at
  from public.invites i
  where lower(i.email) = lower(trim(p_email));
$$;

grant execute on function public.check_invite(text) to anon, authenticated;

-- Server-side profile creation from the invite. Role comes from invites, not client metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_invite public.invites%rowtype;
  v_role text := 'buyer';
  v_consented timestamptz;
begin
  select * into v_invite
  from public.invites
  where lower(email) = lower(new.email);

  if not found then
    raise exception 'Email is not on the pilot invite list.';
  end if;

  if v_invite.role in ('buyer', 'seller', 'admin') then
    v_role := v_invite.role;
  end if;

  v_consented := nullif(new.raw_user_meta_data->>'consented_at', '');

  insert into public.profiles (id, email, role, display_name, consented_at)
  values (new.id, new.email, v_role, new.email, v_consented)
  on conflict (id) do nothing;

  update public.invites
  set used_at = coalesce(used_at, now())
  where lower(email) = lower(new.email);

  return new;
exception when others then
  raise exception 'Database error saving new user: %', sqlerrm;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();


-- Service role (server-side only) privileges for setup, admin and E2E tooling.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all routines in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant all on routines to service_role;

-- Authenticated and anon roles need table-level privileges; RLS policies enforce row access.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all routines in schema public to anon, authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated;
alter default privileges in schema public grant execute on routines to anon, authenticated;
