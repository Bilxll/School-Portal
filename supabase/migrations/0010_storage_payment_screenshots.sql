-- ============================================================================
-- 0010_storage_payment_screenshots.sql
-- Supabase Storage bucket + RLS for parent-uploaded payment proof.
--
-- Files are stored under: payment-screenshots/{student_id}/{voucher_id}/{filename}
-- The student_id folder segment is what RLS checks against — a student can
-- only write/read inside their own folder, never anyone else's.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('payment-screenshots', 'payment-screenshots', false)
on conflict (id) do nothing;

-- Admin: full access to every file in the bucket
create policy "payment_screenshots_admin_all"
  on storage.objects for all
  using (bucket_id = 'payment-screenshots' and public.is_admin())
  with check (bucket_id = 'payment-screenshots' and public.is_admin());

-- Student: can upload into their own folder only
create policy "payment_screenshots_student_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'payment-screenshots'
    and (storage.foldername(name))[1] = public.current_student_id()::text
  );

-- Student: can view files in their own folder only
create policy "payment_screenshots_student_select_own"
  on storage.objects for select
  using (
    bucket_id = 'payment-screenshots'
    and (storage.foldername(name))[1] = public.current_student_id()::text
  );
