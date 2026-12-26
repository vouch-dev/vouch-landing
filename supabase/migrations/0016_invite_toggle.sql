-- 0016_invite_toggle.sql
-- Invite-only mode becomes a database setting. When false, any valid email
-- can sign up as buyer or seller after giving consent. Admins are never
-- self-assigned. Report filing and RLS are unchanged.

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

alter table public.app_settings enable row level security;

-- Only admins (and service role) can read or change settings.
drop policy if exists "admins manage settings" on public.app_settings;
create policy "admins manage settings"
on public.app_settings
for all
using (auth.uid() in (select id from public.profiles where role = 'admin'))
with check (auth.uid() in (select id from public.profiles where role = 'admin'));

-- Pilot default: open sign-up.
insert into public.app_settings (key, value)
values ('invite_only', 'false'::jsonb)
on conflict (key) do nothing;

-- Server-side helper: is invite-only mode on?
create or replace function public.is_invite_only()
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  select coalesce((select (value #>> '{}')::boolean from public.app_settings where key = 'invite_only'), true);
$$;

grant execute on function public.is_invite_only() to anon, authenticated;

-- Admin-only toggle.
create or replace function public.set_invite_only(p_value boolean)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Only admins can change this setting.';
  end if;
  insert into public.app_settings (key, value, updated_at, updated_by)
  values ('invite_only', to_jsonb(p_value), now(), auth.uid())
  on conflict (key) do update
    set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by;
end;
$$;

grant execute on function public.set_invite_only(boolean) to authenticated;

-- Update check_invite to respect the setting.
create or replace function public.check_invite(p_email text)
returns table(role text, used_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_invite_only() then
    -- Open sign-up: no invite row needed.
    return query select 'buyer'::text, null::timestamptz;
    return;
  end if;
  return query
    select i.role, i.used_at
    from public.invites i
    where lower(i.email) = lower(trim(p_email));
end;
$$;

grant execute on function public.check_invite(text) to anon, authenticated;

-- Update auth trigger to handle open sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_invite public.invites%rowtype;
  v_role text := 'buyer';
  v_consented timestamptz;
  v_invite_only boolean;
begin
  v_invite_only := public.is_invite_only();
  v_consented := nullif(new.raw_user_meta_data->>'consented_at', '');

  if v_invite_only then
    select * into v_invite
    from public.invites
    where lower(email) = lower(new.email);

    if not found then
      raise exception 'Email is not on the pilot invite list.';
    end if;

    if v_invite.role in ('buyer', 'seller', 'admin') then
      v_role := v_invite.role;
    end if;
    -- Never allow admin via invite metadata; invites may grant admin only by DB.
    if v_role = 'admin' and not exists (select 1 from public.invites where lower(email)=lower(new.email) and role='admin') then
      v_role := 'buyer';
    end if;

    update public.invites
    set used_at = coalesce(used_at, now())
    where lower(email) = lower(new.email);
  else
    -- Open sign-up: role comes from client metadata but admin is never allowed.
    v_role := coalesce(new.raw_user_meta_data->>'role', 'buyer');
    if v_role not in ('buyer', 'seller') then
      v_role := 'buyer';
    end if;
    if v_consented is null then
      raise exception 'Consent is required to sign up.';
    end if;
  end if;

  insert into public.profiles (id, email, role, display_name, consented_at)
  values (new.id, new.email, v_role, new.email, v_consented)
  on conflict (id) do nothing;

  return new;
exception when others then
  raise exception 'Database error saving new user: %', sqlerrm;
end;
$$;
