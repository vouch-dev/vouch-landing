-- Phase 9.5: single-use confirmation links with expiry.

alter table confirmations
  add column if not exists courier text,
  add column if not exists buyer_contact text,
  add column if not exists expires_at timestamptz,
  add column if not exists invited boolean not null default true,
  add column if not exists tracking_checked boolean not null default false,
  add column if not exists tracking_checked_by uuid references profiles (id) on delete set null,
  add column if not exists tracking_checked_at timestamptz;

-- allow anonymous confirmation submissions by making buyer_id optional
alter table confirmations
  alter column buyer_id drop not null;

-- allow disputes opened by a confirmation without a signed-in reporter
alter table reports
  alter column reporter_id drop not null;