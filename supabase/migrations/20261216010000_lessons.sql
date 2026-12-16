-- Lessons, version history, published view, and publish/archive RPCs for WargaFinance AI.
-- Spec: .bayen/specs/roles.md (§1, §2, §4 "Materi", §6)

-- ---------------------------------------------------------------------------
-- 1. Lesson enum and core tables
-- ---------------------------------------------------------------------------

create type public.lesson_status as enum ('draft', 'published', 'archived');

create table public.lessons (
  id text primary key,
  sort_order int not null,
  status public.lesson_status not null default 'draft',
  published_version_id uuid,
  segments text[] not null default '{}',
  updated_at timestamptz not null default now(),
  constraint lessons_id_slug_check
    check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) between 3 and 40)
);

create table public.lesson_versions (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null references public.lessons (id) on delete cascade,
  content jsonb not null,
  sources text[] not null default '{}',
  checked_at date,
  note text,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint lesson_versions_content_id_check
    check ((content ->> 'id') is not null and (content ->> 'id') = lesson_id)
);

-- Added after both tables exist because lessons and lesson_versions reference each other.
alter table public.lessons
  add constraint lessons_published_version_id_fkey
  foreign key (published_version_id)
  references public.lesson_versions (id);

create index lessons_status_sort_idx
  on public.lessons (status, sort_order);

create index lessons_published_version_idx
  on public.lessons (published_version_id)
  where published_version_id is not null;

create index lesson_versions_lesson_created_idx
  on public.lesson_versions (lesson_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 2. Triggers (updated_at and audit trail)
-- ---------------------------------------------------------------------------

-- Keeps lessons.updated_at current on every update (internal trigger function).
create function public.set_lessons_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger lessons_set_updated_at
  before update on public.lessons
  for each row
  execute function public.set_lessons_updated_at();

revoke all on function public.set_lessons_updated_at() from public, anon, authenticated;

-- Attach the shared audit logger from 20261216000000_roles_base.sql.
create trigger audit_lessons_change
  after insert or update on public.lessons
  for each row
  execute function public.audit_row_change();

create trigger audit_lesson_versions_insert
  after insert on public.lesson_versions
  for each row
  execute function public.audit_row_change();

-- ---------------------------------------------------------------------------
-- 3. Public view (invoker security; base-table RLS filters rows)
-- ---------------------------------------------------------------------------

create view public.published_lessons
with (security_invoker = true) as
select
  l.id,
  l.sort_order,
  l.segments,
  v.id as version_id,
  v.content,
  v.sources,
  v.checked_at,
  l.updated_at
from public.lessons l
join public.lesson_versions v on v.id = l.published_version_id
where l.status = 'published';

-- ---------------------------------------------------------------------------
-- 4. Publish and archive RPCs
-- ---------------------------------------------------------------------------

create function public.publish_lesson(p_lesson_id text, p_version_id uuid)
returns public.lessons
language plpgsql
security definer
set search_path = public
as $$
declare
  v_version public.lesson_versions;
  v_lesson public.lessons;
begin
  if not public.has_permission('lesson.publish') then
    raise exception 'Permission denied: requires lesson.publish'
      using errcode = '42501';
  end if;

  if p_lesson_id is null or p_version_id is null then
    raise exception 'Invalid arguments: lesson_id and version_id are required'
      using errcode = '22023';
  end if;

  select v.*
  into v_version
  from public.lesson_versions v
  where v.id = p_version_id
    and v.lesson_id = p_lesson_id;

  if not found then
    raise exception 'Lesson version % does not belong to lesson %', p_version_id, p_lesson_id
      using errcode = '22023';
  end if;

  if coalesce(array_length(v_version.sources, 1), 0) = 0
     or exists (
       select 1
       from unnest(v_version.sources) as s(url)
       where nullif(btrim(s.url), '') is null
     ) then
    raise exception 'Cannot publish lesson %: sources must not be empty', p_lesson_id
      using errcode = '22023';
  end if;

  if v_version.checked_at is null then
    raise exception 'Cannot publish lesson %: checked_at is required', p_lesson_id
      using errcode = '22023';
  end if;

  update public.lessons
  set status = 'published',
      published_version_id = p_version_id
  where id = p_lesson_id
  returning * into v_lesson;

  if not found then
    raise exception 'Lesson % not found', p_lesson_id
      using errcode = 'P0002';
  end if;

  return v_lesson;
end;
$$;

create function public.archive_lesson(p_lesson_id text)
returns public.lessons
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lesson public.lessons;
begin
  if not public.has_permission('lesson.publish') then
    raise exception 'Permission denied: requires lesson.publish'
      using errcode = '42501';
  end if;

  if p_lesson_id is null then
    raise exception 'Invalid argument: lesson_id is required'
      using errcode = '22023';
  end if;

  update public.lessons
  set status = 'archived'
  where id = p_lesson_id
  returning * into v_lesson;

  if not found then
    raise exception 'Lesson % not found', p_lesson_id
      using errcode = 'P0002';
  end if;

  return v_lesson;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Row-Level Security
-- ---------------------------------------------------------------------------

alter table public.lessons enable row level security;
alter table public.lesson_versions enable row level security;

create policy "lessons_select_published_or_writer"
  on public.lessons
  for select
  to anon, authenticated
  using (status = 'published' or public.has_permission('lesson.write'));

create policy "lessons_insert_writer"
  on public.lessons
  for insert
  to authenticated
  with check (
    public.has_permission('lesson.write')
    and status = 'draft'
    and published_version_id is null
  );

create policy "lessons_update_writer"
  on public.lessons
  for update
  to authenticated
  using (public.has_permission('lesson.write'))
  with check (public.has_permission('lesson.write'));

create policy "lesson_versions_select_published_or_writer"
  on public.lesson_versions
  for select
  to anon, authenticated
  using (
    public.has_permission('lesson.write')
    or exists (
      select 1
      from public.lessons l
      where l.id = lesson_versions.lesson_id
        and l.published_version_id = lesson_versions.id
        and l.status = 'published'
    )
  );

create policy "lesson_versions_insert_writer"
  on public.lesson_versions
  for insert
  to authenticated
  with check (
    public.has_permission('lesson.write')
    and author_id = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- 6. Explicit Data API GRANTs (required because default privileges are empty)
-- ---------------------------------------------------------------------------

revoke all on public.lessons from public, anon, authenticated;
revoke all on public.lesson_versions from public, anon, authenticated;
revoke all on public.published_lessons from public, anon, authenticated;

grant select on public.lessons to anon, authenticated;
grant select on public.lesson_versions to anon, authenticated;
grant select on public.published_lessons to anon, authenticated;

grant insert (id, sort_order, segments) on public.lessons to authenticated;
grant update (sort_order, segments) on public.lessons to authenticated;
grant insert (lesson_id, content, sources, checked_at, note) on public.lesson_versions to authenticated;

grant select, insert, update, delete on public.lessons to service_role;
grant select, insert, update, delete on public.lesson_versions to service_role;
grant select on public.published_lessons to service_role;

revoke all on function public.publish_lesson(text, uuid) from public, anon, authenticated;
revoke all on function public.archive_lesson(text) from public, anon, authenticated;
grant execute on function public.publish_lesson(text, uuid) to authenticated;
grant execute on function public.archive_lesson(text) to authenticated;

-- Anon select policies call has_permission(), which returns false for anon.
grant execute on function public.has_permission(text) to anon;
