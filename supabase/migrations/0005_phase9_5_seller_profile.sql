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