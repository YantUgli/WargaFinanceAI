-- Shared report snapshots, notes, share_report RPC, and payload-cleanup trigger for WargaFinance AI.
-- Spec: .bayen/specs/roles.md (§1, §2, §4 "Pendamping", §6)

-- ---------------------------------------------------------------------------
-- 1. Core tables, constraints, and indexes
-- ---------------------------------------------------------------------------

create table public.shared_reports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  pendamping_id uuid not null references public.profiles (id) on delete cascade,
  pendamping_email text not null,
  range_start date not null,
  range_end date not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  payload jsonb,
  created_at timestamptz not null default now(),
  constraint shared_reports_range_check
    check (range_end >= range_start),
  constraint shared_reports_range_max_days_check
    check (range_end - range_start <= 366),
  constraint shared_reports_expires_max_days_check
    check (expires_at <= created_at + interval '90 days'),
  constraint shared_reports_distinct_users_check
    check (owner_id <> pendamping_id),
  constraint shared_reports_revoked_payload_check
    check ((revoked_at is null) = (payload is not null)),
  -- Coalesce comparisons to false so malformed/partial JSONB never passes via SQL UNKNOWN (NULL).
  constraint shared_reports_payload_shape_check
    check (
      payload is null
      or (
        jsonb_typeof(payload) = 'object'
        and coalesce(payload ->> 'version' = '1', false)
        and coalesce(jsonb_typeof(payload -> 'entries') = 'array', false)
        and case
          when jsonb_typeof(payload -> 'entries') = 'array'
            then jsonb_array_length(payload -> 'entries') <= 2000
          else false
        end
        and octet_length(payload::text) <= 1048576
        and coalesce(jsonb_typeof(payload -> 'range') = 'object', false)
        and coalesce(payload -> 'range' ->> 'start' = range_start::text, false)
        and coalesce(payload -> 'range' ->> 'end' = range_end::text, false)
      )
    )
);

create index shared_reports_owner_created_idx
  on public.shared_reports (owner_id, created_at desc);

create index shared_reports_pendamping_expires_idx
  on public.shared_reports (pendamping_id, expires_at);

create table public.report_notes (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.shared_reports (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null,
  lesson_id text references public.lessons (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint report_notes_body_check
    check (char_length(btrim(body, E' \t\r\n')) between 1 and 1000)
);

create index report_notes_report_created_idx
  on public.report_notes (report_id, created_at);

-- ---------------------------------------------------------------------------
-- 2. Triggers (revoke immutability & payload cleanup; NO audit_log triggers!)
-- ---------------------------------------------------------------------------

-- IMPORTANT (§1.2): Do NOT attach public.audit_row_change() or any trigger that
-- writes to public.audit_log on shared_reports or report_notes. audit_row_change()
-- copies full row JSONB (including shared_reports.payload and note bodies) into
-- audit_log, which admins can read via audit.read.

-- Guards shared_reports updates (security invoker, internal trigger):
--   - service_role/postgres (without end-user JWT) may update fixtures/maintenance.
--   - API users cannot modify a report once revoked (no un-revoke, no edits).
--   - API users cannot alter any column other than revoked_at (with payload nulled on revoke).
create function public.guard_shared_report_update()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_claims text;
  v_jwt_role text;
begin
  v_claims := nullif(btrim(current_setting('request.jwt.claims', true)), '');
  v_jwt_role := coalesce(
    nullif(auth.role(), ''),
    case when v_claims is not null then v_claims::jsonb ->> 'role' else null end
  );

  if current_user in ('postgres', 'supabase_admin', 'service_role')
     and (v_jwt_role is null or v_jwt_role = 'service_role') then
    if new.revoked_at is not null and new.payload is not null then
      new.payload := null;
    end if;
    return new;
  end if;

  if old.revoked_at is not null then
    raise exception 'Report already revoked'
      using errcode = '42501';
  end if;

  if new.id is distinct from old.id
     or new.owner_id is distinct from old.owner_id
     or new.pendamping_id is distinct from old.pendamping_id
     or new.pendamping_email is distinct from old.pendamping_email
     or new.range_start is distinct from old.range_start
     or new.range_end is distinct from old.range_end
     or new.expires_at is distinct from old.expires_at
     or new.created_at is distinct from old.created_at then
    raise exception 'Only revoked_at may be updated on shared_reports'
      using errcode = '42501';
  end if;

  if new.revoked_at is not null then
    new.revoked_at := now();
    new.payload := null;
  elsif new.payload is distinct from old.payload then
    raise exception 'Payload cannot be modified directly'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger guard_shared_report_update_trigger
  before update on public.shared_reports
  for each row
  execute function public.guard_shared_report_update();

revoke all on function public.guard_shared_report_update() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Share RPC (security definer; reads auth.users to resolve pendamping email)
-- ---------------------------------------------------------------------------

create function public.share_report(
  p_pendamping_email text,
  p_range_start date,
  p_range_end date,
  p_expires_in_days int,
  p_payload jsonb
)
returns public.shared_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
  v_email text;
  v_pendamping_id uuid;
  v_now timestamptz;
  v_active_count int;
  v_report public.shared_reports;
begin
  v_owner_id := auth.uid();
  if v_owner_id is null or not public.has_permission('report.share') then
    raise exception 'Permission denied: requires report.share'
      using errcode = '42501';
  end if;

  if p_expires_in_days is null or p_expires_in_days not in (7, 30, 90) then
    raise exception 'expires_in_days must be 7, 30 or 90'
      using errcode = '22023';
  end if;

  v_email := nullif(lower(btrim(coalesce(p_pendamping_email, ''))), '');
  if v_email is not null then
    select p.id
    into v_pendamping_id
    from auth.users u
    join public.profiles p on p.id = u.id
    where lower(u.email) = v_email
      and p.role = 'pendamping'
    limit 1;
  end if;

  -- Keep error identical for unknown email, non-pendamping role, or caller's own email
  -- so callers cannot probe whether an email belongs to an account or what role it has.
  if v_pendamping_id is null or v_pendamping_id = v_owner_id then
    raise exception 'Pendamping dengan email ini belum terdaftar'
      using errcode = 'P0002';
  end if;

  v_now := now();

  select count(*)
  into v_active_count
  from public.shared_reports sr
  where sr.owner_id = v_owner_id
    and sr.revoked_at is null
    and sr.expires_at > v_now;

  if v_active_count >= 20 then
    raise exception 'Too many active reports'
      using errcode = '22023';
  end if;

  insert into public.shared_reports (
    owner_id,
    pendamping_id,
    pendamping_email,
    range_start,
    range_end,
    expires_at,
    payload,
    created_at
  )
  values (
    v_owner_id,
    v_pendamping_id,
    v_email,
    p_range_start,
    p_range_end,
    v_now + make_interval(days => p_expires_in_days),
    p_payload,
    v_now
  )
  returning * into v_report;

  return v_report;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Row-Level Security (no policies for admin or anon; no direct insert/delete)
-- ---------------------------------------------------------------------------

alter table public.shared_reports enable row level security;
alter table public.report_notes enable row level security;

create policy "shared_reports_select_owner"
  on public.shared_reports
  for select
  to authenticated
  using (
    owner_id = auth.uid()
    and public.has_permission('report.share')
  );

create policy "shared_reports_select_pendamping"
  on public.shared_reports
  for select
  to authenticated
  using (
    pendamping_id = auth.uid()
    and revoked_at is null
    and expires_at > now()
    and public.has_permission('report.read_shared')
  );

create policy "shared_reports_update_owner"
  on public.shared_reports
  for update
  to authenticated
  using (
    owner_id = auth.uid()
    and public.has_permission('report.share')
  )
  with check (
    owner_id = auth.uid()
  );

create policy "report_notes_insert_pendamping"
  on public.report_notes
  for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and public.has_permission('report.note')
    and exists (
      select 1
      from public.shared_reports sr
      where sr.id = report_notes.report_id
        and sr.pendamping_id = auth.uid()
        and sr.revoked_at is null
        and sr.expires_at > now()
    )
    and (
      lesson_id is null
      or exists (
        select 1
        from public.lessons l
        where l.id = report_notes.lesson_id
          and l.status = 'published'
      )
    )
  );

create policy "report_notes_select_owner"
  on public.report_notes
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.shared_reports sr
      where sr.id = report_notes.report_id
        and sr.owner_id = auth.uid()
        and public.has_permission('report.share')
    )
  );

create policy "report_notes_select_pendamping"
  on public.report_notes
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.shared_reports sr
      where sr.id = report_notes.report_id
        and sr.pendamping_id = auth.uid()
        and sr.revoked_at is null
        and sr.expires_at > now()
        and public.has_permission('report.read_shared')
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Explicit Data API GRANTs (required because default privileges are empty)
-- ---------------------------------------------------------------------------

revoke all on public.shared_reports from public, anon, authenticated;
revoke all on public.report_notes from public, anon, authenticated;

grant select on public.shared_reports to authenticated;
grant update (revoked_at) on public.shared_reports to authenticated;

grant select on public.report_notes to authenticated;
grant insert (report_id, body, lesson_id) on public.report_notes to authenticated;

grant select, insert, update, delete on public.shared_reports to service_role;
grant select, insert, update, delete on public.report_notes to service_role;

revoke all on function public.share_report(text, date, date, int, jsonb) from public, anon, authenticated;
grant execute on function public.share_report(text, date, date, int, jsonb) to authenticated;
