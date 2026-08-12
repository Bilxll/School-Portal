-- ============================================================================
-- 0011_storage_documents.sql
-- Supabase Storage bucket + RLS for student/teacher/school documents.
--
-- Files are stored under: documents/{owner_type}/{owner_id}/{filename}
-- For school-wide documents, owner_id is the literal string "school".
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

-- Admin: full access to every document
create policy "documents_admin_all"
  on storage.objects for all
  using (bucket_id = 'documents' and public.is_admin())
  with check (bucket_id = 'documents' and public.is_admin());

-- Everyone signed in can read school-wide documents
create policy "documents_school_read_all"
  on storage.objects for select
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = 'school'
    and auth.uid() is not null
  );

-- Student: can read documents filed under their own student_id
create policy "documents_student_read_own"
  on storage.objects for select
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = 'student'
    and (storage.foldername(name))[2] = public.current_student_id()::text
  );

-- Teacher: can read documents filed under their own teacher_id
create policy "documents_teacher_read_own"
  on storage.objects for select
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = 'teacher'
    and (storage.foldername(name))[2] = public.current_teacher_id()::text
  );
