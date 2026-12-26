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
