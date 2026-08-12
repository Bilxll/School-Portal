-- ============================================================================
-- seed.sql — sample data for local development and testing
-- Run AFTER all migrations and AFTER creating at least one real auth user
-- for the admin (see README "Creating your first admin user").
-- ============================================================================

-- Academic session
insert into public.academic_sessions (id, name, start_date, end_date, is_current)
values ('00000000-0000-0000-0000-000000000010', '2026-2027', '2026-08-01', '2027-06-30', true)
on conflict (id) do nothing;

-- Classes & sections
insert into public.classes (id, name, session_id) values
  ('00000000-0000-0000-0000-000000000020', 'Grade 1', '00000000-0000-0000-0000-000000000010'),
  ('00000000-0000-0000-0000-000000000021', 'Grade 5', '00000000-0000-0000-0000-000000000010')
on conflict do nothing;

insert into public.sections (id, class_id, name) values
  ('00000000-0000-0000-0000-000000000030', '00000000-0000-0000-0000-000000000020', 'A'),
  ('00000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-000000000021', 'A'),
  ('00000000-0000-0000-0000-000000000032', '00000000-0000-0000-0000-000000000021', 'B')
on conflict do nothing;

insert into public.subjects (id, class_id, name) values
  ('00000000-0000-0000-0000-000000000040', '00000000-0000-0000-0000-000000000021', 'Mathematics'),
  ('00000000-0000-0000-0000-000000000041', '00000000-0000-0000-0000-000000000021', 'English'),
  ('00000000-0000-0000-0000-000000000042', '00000000-0000-0000-0000-000000000021', 'Science')
on conflict do nothing;

-- Fee structure for Grade 5, current session
insert into public.fee_structures (class_id, session_id, tuition_fee, transport_fee, effective_from)
values ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000010', 8000, 1500, '2026-08-01')
on conflict do nothing;

-- A parent with two children (siblings sharing one parent record)
insert into public.parents (id, father_name, father_whatsapp, mother_name, mother_whatsapp, address)
values ('00000000-0000-0000-0000-000000000050', 'Ahmed Khan', '+923001112222', 'Sara Khan', '+923003334444', 'House 12, Street 4, Karachi')
on conflict (id) do nothing;

insert into public.students (id, admission_number, full_name, dob, gender, parent_id) values
  ('00000000-0000-0000-0000-000000000060', 'ADM-2026-001', 'Ali Khan', '2015-03-12', 'male', '00000000-0000-0000-0000-000000000050'),
  ('00000000-0000-0000-0000-000000000061', 'ADM-2026-002', 'Ayesha Khan', '2017-07-22', 'female', '00000000-0000-0000-0000-000000000050')
on conflict (id) do nothing;

insert into public.student_enrollments (id, student_id, session_id, class_id, section_id, roll_number) values
  ('00000000-0000-0000-0000-000000000070', '00000000-0000-0000-0000-000000000060', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000031', '05'),
  ('00000000-0000-0000-0000-000000000071', '00000000-0000-0000-0000-000000000061', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000030', '12')
on conflict (student_id, session_id) do nothing;

-- Sample fee voucher for Ali Khan (Grade 5)
insert into public.fee_vouchers (enrollment_id, month, due_date, tuition_fee, transport_fee, total_amount)
values ('00000000-0000-0000-0000-000000000070', '2026-08-01', '2026-08-10', 8000, 1500, 9500)
on conflict (enrollment_id, month) do nothing;

-- Subjects + a sample exam for Grade 5, so mark entry / grading has something
-- to work against right away
insert into public.subjects (id, class_id, name) values
  ('00000000-0000-0000-0000-000000000080', '00000000-0000-0000-0000-000000000021', 'Mathematics'),
  ('00000000-0000-0000-0000-000000000081', '00000000-0000-0000-0000-000000000021', 'English'),
  ('00000000-0000-0000-0000-000000000082', '00000000-0000-0000-0000-000000000021', 'Science')
on conflict do nothing;

insert into public.exams (id, name, session_id, class_id, start_date, end_date)
values ('00000000-0000-0000-0000-000000000090', 'Mid-Term Examination', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000021', '2026-10-01', '2026-10-10')
on conflict do nothing;

-- Sample announcement
insert into public.announcements (title, body, type, target_role)
values ('Welcome to the 2026-2027 Session', 'Classes begin August 1st. Please ensure all admission documents are submitted.', 'general', 'all');

-- NOTE: `teachers` and `users` rows depend on real Supabase Auth accounts
-- (auth.users), so they aren't seeded here. Create auth users first (via
-- Supabase dashboard or supabase.auth.admin.createUser with
-- user_metadata.role set), then insert matching rows into public.teachers /
-- link them via public.students.user_id as needed. Once you have a teacher
-- account, assign them to Grade 5 - Section A via their detail page in the
-- admin portal to unlock mark entry against the sample exam above.
