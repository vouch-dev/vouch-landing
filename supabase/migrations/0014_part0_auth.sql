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
