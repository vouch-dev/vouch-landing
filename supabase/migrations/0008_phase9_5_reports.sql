-- Phase 9.5: report filing evidence and payment proof fields.

alter table reports
  add column if not exists happened_at date,
  add column if not exists evidence_count integer not null default 0;

create table if not exists report_evidence (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports (id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes integer,
  created_at timestamptz not null default now()
);

alter table report_evidence enable row level security;

drop policy if exists "evidence readable by reporter or seller owner or admin" on report_evidence;
create policy "evidence readable by reporter or seller owner or admin" on report_evidence
  for select using (
    auth.uid() in (select reporter_id from reports where id = report_id)
    or auth.uid() in (select owner_id from sellers where id = (select seller_id from reports where id = report_id))
    or auth.uid() in (select id from profiles where role = 'admin')
  );

drop policy if exists "reporter inserts evidence" on report_evidence;
create policy "reporter inserts evidence" on report_evidence
  for insert with check (
    auth.uid() in (select reporter_id from reports where id = report_id)
  );

-- Private storage bucket for evidence (create in Supabase dashboard or via SQL).
insert into storage.buckets (id, name, public)
values ('evidence', 'evidence', false)
on conflict (id) do nothing;