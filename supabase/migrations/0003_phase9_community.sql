-- Phase 9: community posts, replies, helpful votes, reports and moderation.

create table if not exists post_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  body text not null,
  is_seller_reply boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists post_helpful (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table if not exists post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  reporter_id uuid not null references profiles (id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists moderation_queue (
  id uuid primary key default gen_random_uuid(),
  target_type text not null,
  target_id uuid not null,
  status text not null default 'open',
  notes text,
  created_at timestamptz not null default now()
);

alter table post_replies enable row level security;
alter table post_helpful enable row level security;
alter table post_reports enable row level security;
alter table moderation_queue enable row level security;

drop policy if exists "replies readable by everyone" on post_replies;
create policy "replies readable by everyone" on post_replies for select using (true);
drop policy if exists "signed in users insert replies" on post_replies;
create policy "signed in users insert replies" on post_replies for insert with check (auth.uid() = author_id);

drop policy if exists "helpful readable by everyone" on post_helpful;
create policy "helpful readable by everyone" on post_helpful for select using (true);
drop policy if exists "signed in users vote helpful" on post_helpful;
create policy "signed in users vote helpful" on post_helpful for insert with check (auth.uid() = user_id);
drop policy if exists "users remove own helpful vote" on post_helpful;
create policy "users remove own helpful vote" on post_helpful for delete using (auth.uid() = user_id);

drop policy if exists "signed in users report posts" on post_reports;
create policy "signed in users report posts" on post_reports for insert with check (auth.uid() = reporter_id);

drop policy if exists "staff read moderation queue" on moderation_queue;
create policy "staff read moderation queue" on moderation_queue for select using (
  auth.uid() in (select id from profiles where role = 'admin')
);