-- Explicit Data API grants for the base roles tables.
--
-- This project's default privileges give anon/authenticated/service_role no
-- SELECT/INSERT/UPDATE/DELETE on tables created by postgres, and no EXECUTE on
-- its functions. Every table and function the API uses must be granted here;
-- RLS policies then decide which rows each role sees.

-- profiles: users read (rows limited by RLS) and edit only their display fields.
grant select on public.profiles to authenticated;
-- (column-level update grant for authenticated is in the base migration)

-- role_permissions and audit_log: read-only for signed-in users (rows limited by RLS).
grant select on public.role_permissions to authenticated;
grant select on public.audit_log to authenticated;

-- service_role (secret key, local maintenance scripts only) bypasses RLS and
-- needs table privileges to seed users and promote an admin.
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.role_permissions to service_role;
grant select on public.audit_log to service_role;

-- Policies call has_permission() as the requesting role.
grant execute on function public.has_permission(text) to authenticated, service_role;
