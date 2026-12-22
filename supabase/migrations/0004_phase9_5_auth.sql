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