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
