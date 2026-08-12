-- ============================================================================
-- 0006_comms_docs.sql
-- Communications & Documents domain: announcements, documents, notifications,
-- whatsapp_logs, audit_logs
-- ============================================================================

create type public.announcement_type as enum ('general', 'holiday', 'emergency', 'exam', 'fee', 'meeting');
create type public.target_role as enum ('all', 'admin', 'teacher', 'student');

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  type public.announcement_type not null default 'general',
  target_role public.target_role not null default 'all',
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index idx_announcements_target on public.announcements(target_role, created_at);

-- ----------------------------------------------------------------------------
-- documents: polymorphic owner (student, teacher, or school-wide)
-- ----------------------------------------------------------------------------
create type public.document_owner_type as enum ('student', 'teacher', 'school');
create type public.document_type as enum (
  'birth_certificate', 'b_form', 'parent_cnic', 'admission_form',
  'transfer_certificate', 'medical_record', 'character_certificate',
  'passport', 'student_picture', 'fee_receipt', 'report_card', 'other'
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_type public.document_owner_type not null,
  owner_id uuid, -- null when owner_type = 'school'
  doc_type public.document_type not null,
  file_url text not null,
  uploaded_by uuid references public.users(id) on delete set null,
  uploaded_at timestamptz not null default now()
);

create index idx_documents_owner on public.documents(owner_type, owner_id);

-- ----------------------------------------------------------------------------
-- notifications: in-app notification feed per user
-- ----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_notifications_user on public.notifications(user_id, is_read);

-- ----------------------------------------------------------------------------
-- whatsapp_logs: outbound message audit trail
-- ----------------------------------------------------------------------------
create type public.whatsapp_recipient_type as enum ('mother', 'father');
create type public.whatsapp_status as enum ('queued', 'sent', 'failed', 'delivered', 'read');

create table public.whatsapp_logs (
  id uuid primary key default gen_random_uuid(),
  recipient_number text not null,
  recipient_type public.whatsapp_recipient_type not null,
  message_type text not null, -- 'fee_voucher' | 'reminder' | 'payment_approved' | ...
  status public.whatsapp_status not null default 'queued',
  sent_at timestamptz,
  related_id uuid, -- e.g. fee_voucher id, announcement id
  created_at timestamptz not null default now()
);

create index idx_whatsapp_logs_status on public.whatsapp_logs(status);
create index idx_whatsapp_logs_related on public.whatsapp_logs(related_id);

-- ----------------------------------------------------------------------------
-- audit_logs: system-wide activity trail
-- ----------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  action text not null, -- 'insert' | 'update' | 'delete' | 'login' | ...
  table_name text,
  record_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index idx_audit_logs_table_record on public.audit_logs(table_name, record_id);
create index idx_audit_logs_user on public.audit_logs(user_id, created_at);
