-- ============================================================================
-- 0003_classes.sql
-- Classes domain: classes, sections, subjects, student_enrollments,
-- teacher_class_assignments
-- ============================================================================

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  session_id uuid not null references public.academic_sessions(id) on delete cascade,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (name, session_id)
);

create index idx_classes_session on public.classes(session_id);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (class_id, name)
);

create index idx_sections_class on public.sections(class_id);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (class_id, name)
);

create index idx_subjects_class on public.subjects(class_id);

-- ----------------------------------------------------------------------------
-- student_enrollments: one row per student per session. This is the
-- "snapshot" that holds a student's class/section for that session. Fee
-- vouchers, exam results, and report cards all reference enrollment_id
-- rather than student_id + class_id directly, so history stays intact
-- across promotions.
-- ----------------------------------------------------------------------------
create type public.promotion_status as enum ('active', 'promoted', 'retained', 'transferred_out', 'graduated');

create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  session_id uuid not null references public.academic_sessions(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete restrict,
  section_id uuid not null references public.sections(id) on delete restrict,
  roll_number text,
  enrollment_date date not null default current_date,
  promotion_status public.promotion_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, session_id)
);

create index idx_enrollments_student on public.student_enrollments(student_id);
create index idx_enrollments_session on public.student_enrollments(session_id);
create index idx_enrollments_class_section on public.student_enrollments(class_id, section_id);

create trigger trg_enrollments_updated_at
  before update on public.student_enrollments
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- teacher_class_assignments: homeroom model — one teacher per class/section
-- per session, teaching all subjects for that class.
-- ----------------------------------------------------------------------------
create table public.teacher_class_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  section_id uuid not null references public.sections(id) on delete cascade,
  session_id uuid not null references public.academic_sessions(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (class_id, section_id, session_id)
);

create index idx_assignments_teacher on public.teacher_class_assignments(teacher_id);
create index idx_assignments_class_section on public.teacher_class_assignments(class_id, section_id);
