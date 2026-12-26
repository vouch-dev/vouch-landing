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
