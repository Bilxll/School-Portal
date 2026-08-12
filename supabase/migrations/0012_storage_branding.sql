-- ============================================================================
-- 0012_storage_branding.sql
-- Public bucket for the school logo — needs to render unauthenticated on
-- the login page and on printed receipts/report cards, so (unlike
-- payment-screenshots and documents) this one is public-read by design.
-- Only the logo goes here; nothing sensitive.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('branding', 'branding', true)
on conflict (id) do nothing;

create policy "branding_public_read"
  on storage.objects for select
  using (bucket_id = 'branding');

create policy "branding_admin_write"
  on storage.objects for all
  using (bucket_id = 'branding' and public.is_admin())
  with check (bucket_id = 'branding' and public.is_admin());
