-- ============================================================================
-- 0001_extensions_and_core.sql
-- Extensions + Core/Auth domain: users, school_settings, academic_sessions
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "pg_cron";

-- ----------------------------------------------------------------------------
-- Generic updated_at trigger, reused by every table below
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- users: one row per auth.users row, carries the app role
-- ----------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'teacher', 'student');

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null,
  email text not null,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_users_role on public.users(role);

create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- Keep public.users.role in sync with the auth user's metadata so RLS policies
-- (which read from public.users) always match what Supabase Auth issued.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, role, email)
  values (
    new.id,
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'student'),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- school_settings: single row of school-wide configuration
-- ----------------------------------------------------------------------------
create table public.school_settings (
  id uuid primary key default gen_random_uuid(),
  school_name text not null default 'My School',
  logo_url text,
  address text,
  phone text,
  email text,
  website text,
  late_fee_rules jsonb not null default '{
    "grace_period_days": 5,
    "type": "flat",
    "amount": 0,
    "escalation": []
  }'::jsonb,
  grading_system jsonb not null default '[
    {"grade": "A+", "min_percentage": 90},
    {"grade": "A",  "min_percentage": 80},
    {"grade": "B",  "min_percentage": 70},
    {"grade": "C",  "min_percentage": 60},
    {"grade": "D",  "min_percentage": 50},
    {"grade": "F",  "min_percentage": 0}
  ]'::jsonb,
  whatsapp_templates jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint single_row check (id = '00000000-0000-0000-0000-000000000001')
);

create trigger trg_school_settings_updated_at
  before update on public.school_settings
  for each row execute function public.set_updated_at();

insert into public.school_settings (id) values ('00000000-0000-0000-0000-000000000001');

-- ----------------------------------------------------------------------------
-- academic_sessions: e.g. "2026-2027"
-- ----------------------------------------------------------------------------
create table public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  start_date date not null,
  end_date date not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  constraint valid_range check (end_date > start_date)
);

create index idx_academic_sessions_current on public.academic_sessions(is_current) where is_current = true;

-- Only one session can be "current" at a time
create or replace function public.enforce_single_current_session()
returns trigger
language plpgsql
as $$
begin
  if new.is_current then
    update public.academic_sessions
      set is_current = false
      where id <> new.id and is_current = true;
  end if;
  return new;
end;
$$;

create trigger trg_single_current_session
  before insert or update on public.academic_sessions
  for each row execute function public.enforce_single_current_session();
