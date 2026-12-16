-- Base roles, permissions, profiles, and audit logging for WargaFinance AI.
-- Spec: .bayen/specs/roles.md (§1, §2, §4)

-- ---------------------------------------------------------------------------
-- 1. Role enum and core tables
-- ---------------------------------------------------------------------------

create type public.app_role as enum ('pemilik', 'pendamping', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'pemilik',
  owner_name text not null,
  shop_name text,
  business_category text,
  created_at timestamptz not null default now()
);

create table public.role_permissions (
  role public.app_role not null,
  permission text not null,
  primary key (role, permission)
);

-- Seed exact permissions from spec §2 table (no extras).
insert into public.role_permissions (role, permission) values
  ('pemilik', 'lesson.read'),
  ('pemilik', 'report.share'),
  ('pemilik', 'ticket.create'),
  ('pendamping', 'lesson.read'),
  ('pendamping', 'ticket.create'),
  ('pendamping', 'report.read_shared'),
  ('pendamping', 'report.note'),
  ('admin', 'lesson.read'),
  ('admin', 'lesson.write'),
  ('admin', 'lesson.publish'),
  ('admin', 'crm.profile.read'),
  ('admin', 'crm.ticket.manage'),
  ('admin', 'crm.announcement.manage'),
  ('admin', 'stats.read'),
  ('admin', 'audit.read');

create table public.audit_log (
  id bigserial primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text not null,
  at timestamptz not null default now(),
  details jsonb
);

create index audit_log_entity_idx on public.audit_log (entity, entity_id, at desc);
create index audit_log_at_idx on public.audit_log (at desc);

-- ---------------------------------------------------------------------------
-- 2. Permission lookup helper (used by RLS policies and RPCs)
-- ---------------------------------------------------------------------------

create function public.has_permission(p text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles pr
    join public.role_permissions rp on rp.role = pr.role
    where pr.id = auth.uid()
      and rp.permission = p
  );
$$;

-- ---------------------------------------------------------------------------
-- 3. Trigger functions (internal only; direct execute revoked from API roles)
-- ---------------------------------------------------------------------------

-- Creates a profile row when a new user is inserted into auth.users.
-- Only 'pemilik' and 'pendamping' are accepted from signup metadata; any other
-- value (including 'admin') falls back to 'pemilik'.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_raw_role text;
  v_role public.app_role;
  v_owner_name text;
  v_shop_name text;
  v_business_category text;
begin
  v_raw_role := new.raw_user_meta_data ->> 'role';
  v_role := case
    when v_raw_role in ('pemilik', 'pendamping') then v_raw_role::public.app_role
    else 'pemilik'::public.app_role
  end;

  v_owner_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'owner_name', '')), '');
  if v_owner_name is null then
    v_owner_name := coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Pengguna');
  end if;

  v_shop_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'shop_name', '')), '');
  v_business_category := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'business_category', '')), '');

  insert into public.profiles (id, role, owner_name, shop_name, business_category)
  values (new.id, v_role, v_owner_name, v_shop_name, v_business_category);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Rejects changes to profiles.role via API calls (even by admins).
-- Runs as SECURITY INVOKER so current_user reflects the real session role:
--   - 'postgres' / 'supabase_admin' in the Supabase Dashboard SQL editor or psql
--   - 'service_role' in PostgREST requests authenticated with the service_role/secret key
--   - 'authenticated' / 'anon' in end-user API requests
-- We check BOTH current_user and the JWT role claim (via auth.role() and
-- current_setting('request.jwt.claims', true)) so that:
--   1. Direct SQL connections without a JWT (v_jwt_role is null) succeed only when
--      current_user is 'postgres', 'supabase_admin', or 'service_role'.
--   2. PostgREST API requests succeed only when both current_user and the verified
--      JWT claim equal 'service_role'.
--   3. If a future SECURITY DEFINER function owned by postgres updates profiles
--      during an authenticated API request, v_jwt_role remains 'authenticated'
--      (neither null nor 'service_role'), so role escalation is still blocked.
create function public.prevent_role_change()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_claims text;
  v_jwt_role text;
begin
  if new.role is not distinct from old.role then
    return new;
  end if;

  v_claims := nullif(btrim(current_setting('request.jwt.claims', true)), '');
  v_jwt_role := coalesce(
    nullif(auth.role(), ''),
    case when v_claims is not null then v_claims::jsonb ->> 'role' else null end
  );

  if current_user in ('postgres', 'supabase_admin', 'service_role')
     and (v_jwt_role is null or v_jwt_role = 'service_role') then
    return new;
  end if;

  raise exception 'Role cannot be changed via API'
    using errcode = '42501';
end;
$$;

create trigger prevent_role_change_on_profiles
  before update on public.profiles
  for each row execute function public.prevent_role_change();

-- Generic audit logger; later tasks attach it to lessons, lesson_versions,
-- announcements, and ticket status changes. Optional trigger arg 0 overrides
-- the default lower(tg_op) action name.
create function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action text;
  v_entity_id text;
  v_details jsonb;
  v_old_changed jsonb;
  v_new_changed jsonb;
begin
  v_action := case
    when tg_nargs >= 1 and nullif(tg_argv[0], '') is not null then tg_argv[0]
    else lower(tg_op)
  end;

  if tg_op = 'INSERT' then
    v_entity_id := coalesce(to_jsonb(new) ->> 'id', '');
    v_details := jsonb_build_object('new', to_jsonb(new));
  elsif tg_op = 'DELETE' then
    v_entity_id := coalesce(to_jsonb(old) ->> 'id', '');
    v_details := jsonb_build_object('old', to_jsonb(old));
  else
    v_entity_id := coalesce(to_jsonb(new) ->> 'id', '');
    select
      coalesce(jsonb_object_agg(n.key, o.value), '{}'::jsonb),
      coalesce(jsonb_object_agg(n.key, n.value), '{}'::jsonb)
    into v_old_changed, v_new_changed
    from jsonb_each(to_jsonb(new)) as n(key, value)
    left join jsonb_each(to_jsonb(old)) as o(key, value) on o.key = n.key
    where n.value is distinct from o.value;

    v_details := jsonb_build_object('old', v_old_changed, 'new', v_new_changed);
  end if;

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), v_action, tg_table_name, v_entity_id, v_details);

  return coalesce(new, old);
end;
$$;

create trigger audit_profile_role_change
  after update of role on public.profiles
  for each row
  when (old.role is distinct from new.role)
  execute function public.audit_row_change('role_change');

-- Revoke default execute on internal trigger functions from API roles.
-- handle_new_user fires on auth.users under supabase_auth_admin, so preserve
-- execute for supabase_auth_admin when present.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.prevent_role_change() from public, anon, authenticated;
revoke all on function public.audit_row_change() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.handle_new_user() to supabase_auth_admin;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 4. Row-Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.audit_log enable row level security;

-- profiles: read own row; read all with crm.profile.read; update own row
-- (role protected by trigger). No insert/delete via API.
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

create policy "profiles_select_crm"
  on public.profiles
  for select
  to authenticated
  using (public.has_permission('crm.profile.read'));

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Column-level grant: end users may only edit their display fields. id, role,
-- and created_at stay read-only at the privilege level, in addition to the
-- row policy above and the prevent_role_change trigger.
revoke update on public.profiles from anon, authenticated;
grant update (owner_name, shop_name, business_category) on public.profiles to authenticated;

-- role_permissions: read for authenticated; no writes via API.
create policy "role_permissions_select_authenticated"
  on public.role_permissions
  for select
  to authenticated
  using (true);

-- audit_log: read with audit.read; no writes via API.
create policy "audit_log_select_with_permission"
  on public.audit_log
  for select
  to authenticated
  using (public.has_permission('audit.read'));
