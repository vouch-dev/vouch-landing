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
