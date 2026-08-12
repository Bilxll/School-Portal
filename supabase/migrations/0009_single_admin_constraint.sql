-- ============================================================================
-- 0009_single_admin_constraint.sql
-- Hard constraint: the spec requires exactly ONE admin account. Enforce it
-- in the database too, not just in the app layer (scripts/create-admin.mjs),
-- so it holds even if someone inserts/updates public.users directly.
-- ============================================================================

create or replace function public.enforce_single_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'admin' then
    if exists (
      select 1 from public.users
      where role = 'admin' and id <> new.id
    ) then
      raise exception 'Only one admin account is allowed.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_enforce_single_admin
  before insert or update of role on public.users
  for each row execute function public.enforce_single_admin();
