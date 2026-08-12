-- ============================================================================
-- 0002_people.sql
-- People domain: parents, students, teachers
-- ============================================================================

-- ----------------------------------------------------------------------------
-- parents: one row per household; siblings share a parent_id
-- ----------------------------------------------------------------------------
create table public.parents (
  id uuid primary key default gen_random_uuid(),
  father_name text,
  father_whatsapp text,
  father_cnic text,
  mother_name text,
  mother_whatsapp text,
  mother_cnic text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint at_least_one_contact check (
    father_whatsapp is not null or mother_whatsapp is not null
  )
);

create trigger trg_parents_updated_at
  before update on public.parents
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- students: permanent identity record; never mutated for promotions
-- (current class/section comes from student_enrollments, see 0003)
-- ----------------------------------------------------------------------------
create type public.student_status as enum ('active', 'graduated', 'left');
create type public.gender as enum ('male', 'female', 'other');

create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.users(id) on delete set null,
  admission_number text not null unique,
  full_name text not null,
  dob date,
  gender public.gender,
  photo_url text,
  parent_id uuid not null references public.parents(id) on delete restrict,
  admission_date date not null default current_date,
  status public.student_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_students_parent on public.students(parent_id);
create index idx_students_status on public.students(status);
create index idx_students_full_name on public.students using gin (to_tsvector('simple', full_name));

create trigger trg_students_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- teachers
-- ----------------------------------------------------------------------------
create type public.teacher_status as enum ('active', 'inactive');

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.users(id) on delete set null,
  full_name text not null,
  phone text,
  whatsapp text,
  photo_url text,
  qualification text,
  joining_date date not null default current_date,
  status public.teacher_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_teachers_status on public.teachers(status);

create trigger trg_teachers_updated_at
  before update on public.teachers
  for each row execute function public.set_updated_at();
