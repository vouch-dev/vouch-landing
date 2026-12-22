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