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