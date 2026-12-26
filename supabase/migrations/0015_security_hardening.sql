-- 0015_security_hardening.sql
-- Security hardening for public pilot: drop legacy permissive policies,
-- protect role/tier/verification fields, enforce transaction match on reports,
-- and revoke client access to app_secrets.

-- Drop legacy policies that expose profiles/invites or allow self-grant.
drop policy if exists "profiles readable by everyone" on public.profiles;
drop policy if exists "users insert own profile" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
drop policy if exists "anyone can read own invite by email" on public.invites;

-- Revoke direct client access to app_secrets (RLS already denies; revoke for defense in depth).
revoke all on public.app_secrets from anon;
revoke all on public.app_secrets from authenticated;

-- Protect profile role: only admins or service role can change role.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
before update on public.profiles
for each row execute function public.protect_profile_role();

-- Protect seller tier and scoring fields from non-admin client updates.
create or replace function public.protect_seller_tier()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.tier := old.tier;
    new.confirmed_deliveries := old.confirmed_deliveries;
    new.independent_share := old.independent_share;
    new.dispute_rate := old.dispute_rate;
    new.open_disputes := old.open_disputes;
    new.owner_id := old.owner_id;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_seller_tier on public.sellers;
create trigger protect_seller_tier
before update on public.sellers
for each row execute function public.protect_seller_tier();

-- On insert, force safe defaults for non-admins.
create or replace function public.protect_seller_insert()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.tier := 'unverified';
    new.confirmed_deliveries := 0;
    new.independent_share := 0;
    new.dispute_rate := 0;
    new.open_disputes := 0;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_seller_insert on public.sellers;
create trigger protect_seller_insert
before insert on public.sellers
for each row execute function public.protect_seller_insert();

-- Seller verification: restrict self-service to scheduling only; protect verified fields.
drop policy if exists "owners insert own verification" on public.seller_verifications;
create policy "owners insert own verification" on public.seller_verifications
  for insert with check (
    auth.uid() in (select owner_id from public.sellers where id = seller_id)
    and status in ('not_started', 'video_call_scheduled')
  );

create or replace function public.protect_verification()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    -- Non-admins cannot mark verified/rejected or set verified_by/verified_at.
    if new.status not in ('not_started', 'video_call_scheduled') then
      new.status := coalesce(old.status, 'not_started');
    end if;
    new.verified_at := old.verified_at;
    new.verified_by := old.verified_by;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_verification on public.seller_verifications;
create trigger protect_verification
before update on public.seller_verifications
for each row execute function public.protect_verification();

-- Report filing must be backed by a matching payment identifier.
create or replace function public.protect_report_filing()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.match_payment_identifier(new.seller_id, new.transaction_ref) then
    raise exception 'Transaction ID does not match a payment identifier for this seller.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_report_filing on public.reports;
create trigger protect_report_filing
before insert on public.reports
for each row execute function public.protect_report_filing();
