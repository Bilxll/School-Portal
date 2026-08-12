-- ============================================================================
-- 0007_rls_policies.sql
-- Row Level Security: helper functions + policies for every table
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper functions (security definer, so they can read public.users /
-- students / teachers regardless of the calling role's own RLS)
-- ----------------------------------------------------------------------------
create or replace function public.current_role_name()
returns public.user_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.users where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_teacher()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'teacher');
$$;

create or replace function public.is_student()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'student');
$$;

create or replace function public.current_teacher_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select id from public.teachers where user_id = auth.uid();
$$;

create or replace function public.current_student_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select id from public.students where user_id = auth.uid();
$$;

-- True if the calling teacher is the homeroom teacher for the given enrollment
create or replace function public.teaches_enrollment(p_enrollment_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.student_enrollments se
    join public.teacher_class_assignments tca
      on tca.class_id = se.class_id
     and tca.section_id = se.section_id
     and tca.session_id = se.session_id
    where se.id = p_enrollment_id
      and tca.teacher_id = public.current_teacher_id()
  );
$$;

-- True if the given enrollment belongs to the calling student
create or replace function public.owns_enrollment(p_enrollment_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.student_enrollments se
    where se.id = p_enrollment_id
      and se.student_id = public.current_student_id()
  );
$$;

-- True if the given voucher belongs to the calling student
create or replace function public.owns_voucher(p_voucher_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.fee_vouchers fv
    join public.student_enrollments se on se.id = fv.enrollment_id
    where fv.id = p_voucher_id
      and se.student_id = public.current_student_id()
  );
$$;

-- ============================================================================
-- Enable RLS everywhere
-- ============================================================================
alter table public.users enable row level security;
alter table public.school_settings enable row level security;
alter table public.academic_sessions enable row level security;
alter table public.parents enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.sections enable row level security;
alter table public.subjects enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.teacher_class_assignments enable row level security;
alter table public.fee_structures enable row level security;
alter table public.discounts enable row level security;
alter table public.installment_plans enable row level security;
alter table public.installments enable row level security;
alter table public.fee_vouchers enable row level security;
alter table public.payment_screenshots enable row level security;
alter table public.receipts enable row level security;
alter table public.student_ledger enable row level security;
alter table public.exams enable row level security;
alter table public.exam_results enable row level security;
alter table public.report_cards enable row level security;
alter table public.announcements enable row level security;
alter table public.documents enable row level security;
alter table public.notifications enable row level security;
alter table public.whatsapp_logs enable row level security;
alter table public.audit_logs enable row level security;

-- ============================================================================
-- users
-- ============================================================================
create policy "users_select_self_or_admin" on public.users
  for select using (id = auth.uid() or public.is_admin());
create policy "users_admin_manage" on public.users
  for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- school_settings — everyone signed in can read, only admin can write
-- ============================================================================
create policy "school_settings_read_all" on public.school_settings
  for select using (auth.uid() is not null);
create policy "school_settings_admin_write" on public.school_settings
  for update using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- academic_sessions — everyone signed in can read, only admin can write
-- ============================================================================
create policy "sessions_read_all" on public.academic_sessions
  for select using (auth.uid() is not null);
create policy "sessions_admin_write" on public.academic_sessions
  for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- parents — admin full access; a student may read their own parent record
-- ============================================================================
create policy "parents_admin_all" on public.parents
  for all using (public.is_admin()) with check (public.is_admin());
create policy "parents_student_read_own" on public.parents
  for select using (
    exists (
      select 1 from public.students s
      where s.parent_id = parents.id and s.id = public.current_student_id()
    )
  );

-- ============================================================================
-- students — admin full access; teachers read students in their classes;
-- a student reads only their own record
-- ============================================================================
create policy "students_admin_all" on public.students
  for all using (public.is_admin()) with check (public.is_admin());
create policy "students_self_read" on public.students
  for select using (id = public.current_student_id());
create policy "students_teacher_read" on public.students
  for select using (
    public.is_teacher() and exists (
      select 1 from public.student_enrollments se
      join public.teacher_class_assignments tca
        on tca.class_id = se.class_id
       and tca.section_id = se.section_id
       and tca.session_id = se.session_id
      where se.student_id = students.id
        and tca.teacher_id = public.current_teacher_id()
    )
  );

-- ============================================================================
-- teachers — admin full access; teachers can read their own record
-- ============================================================================
create policy "teachers_admin_all" on public.teachers
  for all using (public.is_admin()) with check (public.is_admin());
create policy "teachers_self_read" on public.teachers
  for select using (user_id = auth.uid());

-- ============================================================================
-- classes / sections / subjects — readable by any signed-in user, writable
-- by admin only (teachers/students only need to browse structure)
-- ============================================================================
create policy "classes_read_all" on public.classes
  for select using (auth.uid() is not null);
create policy "classes_admin_write" on public.classes
  for all using (public.is_admin()) with check (public.is_admin());

create policy "sections_read_all" on public.sections
  for select using (auth.uid() is not null);
create policy "sections_admin_write" on public.sections
  for all using (public.is_admin()) with check (public.is_admin());

create policy "subjects_read_all" on public.subjects
  for select using (auth.uid() is not null);
create policy "subjects_admin_write" on public.subjects
  for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- student_enrollments — admin full access; teacher reads their own
-- class/section; student reads their own enrollments
-- ============================================================================
create policy "enrollments_admin_all" on public.student_enrollments
  for all using (public.is_admin()) with check (public.is_admin());
create policy "enrollments_student_read_own" on public.student_enrollments
  for select using (student_id = public.current_student_id());
create policy "enrollments_teacher_read_own_class" on public.student_enrollments
  for select using (
    public.is_teacher() and exists (
      select 1 from public.teacher_class_assignments tca
      where tca.class_id = student_enrollments.class_id
        and tca.section_id = student_enrollments.section_id
        and tca.session_id = student_enrollments.session_id
        and tca.teacher_id = public.current_teacher_id()
    )
  );

-- ============================================================================
-- teacher_class_assignments — admin full access; teacher reads their own
-- ============================================================================
create policy "assignments_admin_all" on public.teacher_class_assignments
  for all using (public.is_admin()) with check (public.is_admin());
create policy "assignments_teacher_read_own" on public.teacher_class_assignments
  for select using (teacher_id = public.current_teacher_id());

-- ============================================================================
-- Finance tables — admin only. Teachers have NO access whatsoever (per spec).
-- Students see only rows tied to their own enrollment/voucher, and may only
-- insert payment_screenshots (they cannot approve their own payments).
-- ============================================================================
create policy "fee_structures_admin_all" on public.fee_structures
  for all using (public.is_admin()) with check (public.is_admin());

create policy "discounts_admin_all" on public.discounts
  for all using (public.is_admin()) with check (public.is_admin());
create policy "discounts_student_read_own" on public.discounts
  for select using (public.owns_voucher(voucher_id));

create policy "installment_plans_admin_all" on public.installment_plans
  for all using (public.is_admin()) with check (public.is_admin());
create policy "installment_plans_student_read_own" on public.installment_plans
  for select using (public.owns_voucher(voucher_id));

create policy "installments_admin_all" on public.installments
  for all using (public.is_admin()) with check (public.is_admin());
create policy "installments_student_read_own" on public.installments
  for select using (
    exists (
      select 1 from public.installment_plans ip
      where ip.id = installments.plan_id and public.owns_voucher(ip.voucher_id)
    )
  );

create policy "vouchers_admin_all" on public.fee_vouchers
  for all using (public.is_admin()) with check (public.is_admin());
create policy "vouchers_student_read_own" on public.fee_vouchers
  for select using (public.owns_enrollment(enrollment_id));

create policy "payments_admin_all" on public.payment_screenshots
  for all using (public.is_admin()) with check (public.is_admin());
create policy "payments_student_read_own" on public.payment_screenshots
  for select using (public.owns_voucher(voucher_id));
create policy "payments_student_insert_own" on public.payment_screenshots
  for insert with check (public.owns_voucher(voucher_id));

create policy "receipts_admin_all" on public.receipts
  for all using (public.is_admin()) with check (public.is_admin());
create policy "receipts_student_read_own" on public.receipts
  for select using (public.owns_voucher(voucher_id));

create policy "ledger_admin_all" on public.student_ledger
  for all using (public.is_admin()) with check (public.is_admin());
create policy "ledger_student_read_own" on public.student_ledger
  for select using (student_id = public.current_student_id());

-- ============================================================================
-- Academics — admin full access; teacher manages results for their own
-- class; student/parent reads only their own results and published report
-- cards
-- ============================================================================
create policy "exams_admin_all" on public.exams
  for all using (public.is_admin()) with check (public.is_admin());
create policy "exams_read_all_signed_in" on public.exams
  for select using (auth.uid() is not null);

create policy "results_admin_all" on public.exam_results
  for all using (public.is_admin()) with check (public.is_admin());
create policy "results_teacher_manage_own_class" on public.exam_results
  for all using (public.is_teacher() and public.teaches_enrollment(enrollment_id))
  with check (public.is_teacher() and public.teaches_enrollment(enrollment_id));
create policy "results_student_read_own" on public.exam_results
  for select using (public.owns_enrollment(enrollment_id));

create policy "report_cards_admin_all" on public.report_cards
  for all using (public.is_admin()) with check (public.is_admin());
create policy "report_cards_teacher_read_own_class" on public.report_cards
  for select using (public.is_teacher() and public.teaches_enrollment(enrollment_id));
create policy "report_cards_student_read_own_published" on public.report_cards
  for select using (public.owns_enrollment(enrollment_id) and published_at is not null);

-- ============================================================================
-- announcements — admin writes; everyone reads announcements targeted to
-- their role (or 'all')
-- ============================================================================
create policy "announcements_admin_all" on public.announcements
  for all using (public.is_admin()) with check (public.is_admin());
create policy "announcements_read_targeted" on public.announcements
  for select using (
    target_role = 'all' or target_role::text = public.current_role_name()::text
  );

-- ============================================================================
-- documents — admin full access; teacher reads own docs; student reads
-- their own docs; school-wide docs readable by all signed-in users
-- ============================================================================
create policy "documents_admin_all" on public.documents
  for all using (public.is_admin()) with check (public.is_admin());
create policy "documents_school_read_all" on public.documents
  for select using (owner_type = 'school' and auth.uid() is not null);
create policy "documents_student_read_own" on public.documents
  for select using (owner_type = 'student' and owner_id = public.current_student_id());
create policy "documents_teacher_read_own" on public.documents
  for select using (owner_type = 'teacher' and owner_id = public.current_teacher_id());

-- ============================================================================
-- notifications — every user only sees their own
-- ============================================================================
create policy "notifications_owner_all" on public.notifications
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications_admin_all" on public.notifications
  for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- whatsapp_logs / audit_logs — admin only
-- ============================================================================
create policy "whatsapp_logs_admin_all" on public.whatsapp_logs
  for all using (public.is_admin()) with check (public.is_admin());

create policy "audit_logs_admin_read" on public.audit_logs
  for select using (public.is_admin());
create policy "audit_logs_system_insert" on public.audit_logs
  for insert with check (true);
