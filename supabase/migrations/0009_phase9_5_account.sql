-- Phase 9.5: account export and deletion request.

alter table profiles
  add column if not exists deletion_requested_at timestamptz,
  add column if not exists deleted_at timestamptz;