-- ============================================================================
-- 0005_academics.sql
-- Academics domain: exams, exam_results, report_cards
-- ============================================================================

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  session_id uuid not null references public.academic_sessions(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  constraint valid_exam_range check (end_date >= start_date)
);

create index idx_exams_session_class on public.exams(session_id, class_id);

-- ----------------------------------------------------------------------------
-- exam_results: one row per student per subject per exam. teacher_id is
-- denormalized (kept even if the class's teacher changes later) so there's
-- an audit trail of who actually entered the marks.
-- ----------------------------------------------------------------------------
create table public.exam_results (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  enrollment_id uuid not null references public.student_enrollments(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  marks_obtained numeric(6,2) not null,
  total_marks numeric(6,2) not null,
  teacher_id uuid references public.teachers(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (exam_id, enrollment_id, subject_id),
  constraint marks_in_range check (marks_obtained >= 0 and marks_obtained <= total_marks)
);

create index idx_results_exam on public.exam_results(exam_id);
create index idx_results_enrollment on public.exam_results(enrollment_id);

create trigger trg_exam_results_updated_at
  before update on public.exam_results
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- report_cards: aggregated result per student per exam, generated once all
-- subject marks are in
-- ----------------------------------------------------------------------------
create table public.report_cards (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.student_enrollments(id) on delete cascade,
  exam_id uuid not null references public.exams(id) on delete cascade,
  total numeric(8,2) not null,
  percentage numeric(5,2) not null,
  grade text not null,
  position int,
  pdf_url text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (enrollment_id, exam_id)
);

create index idx_report_cards_enrollment on public.report_cards(enrollment_id);
create index idx_report_cards_exam on public.report_cards(exam_id);
