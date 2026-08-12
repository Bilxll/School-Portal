-- ============================================================================
-- 0004_fees.sql
-- Fees domain: fee_structures, discounts, installment_plans, installments,
-- fee_vouchers, payment_screenshots, receipts, student_ledger
-- ============================================================================

create table public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  session_id uuid not null references public.academic_sessions(id) on delete cascade,
  tuition_fee numeric(12,2) not null default 0,
  transport_fee numeric(12,2) not null default 0,
  other_charges jsonb not null default '[]'::jsonb, -- [{label, amount}]
  effective_from date not null default current_date,
  created_at timestamptz not null default now(),
  unique (class_id, session_id, effective_from)
);

create index idx_fee_structures_class_session on public.fee_structures(class_id, session_id);

-- ----------------------------------------------------------------------------
-- fee_vouchers: one per student per month. References enrollment, not
-- student/class directly, so the voucher always reflects the class the
-- student was actually in that month.
-- ----------------------------------------------------------------------------
create type public.voucher_status as enum ('unpaid', 'pending_verification', 'paid', 'overdue', 'cancelled');

create table public.fee_vouchers (
  id uuid primary key default gen_random_uuid(),
  voucher_number text not null unique,
  enrollment_id uuid not null references public.student_enrollments(id) on delete cascade,
  month date not null, -- first day of the billing month
  issue_date date not null default current_date,
  due_date date not null,
  tuition_fee numeric(12,2) not null default 0,
  transport_fee numeric(12,2) not null default 0,
  other_charges numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  previous_balance numeric(12,2) not null default 0,
  late_fee numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  status public.voucher_status not null default 'unpaid',
  pdf_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (enrollment_id, month)
);

create index idx_vouchers_enrollment on public.fee_vouchers(enrollment_id);
create index idx_vouchers_status on public.fee_vouchers(status);
create index idx_vouchers_due_date on public.fee_vouchers(due_date);
create index idx_vouchers_month on public.fee_vouchers(month);

create trigger trg_vouchers_updated_at
  before update on public.fee_vouchers
  for each row execute function public.set_updated_at();

-- Auto-generate voucher numbers: SV-<YYYYMM>-<sequence>
create sequence if not exists public.voucher_number_seq;

create or replace function public.generate_voucher_number()
returns trigger
language plpgsql
as $$
begin
  if new.voucher_number is null then
    new.voucher_number := 'SV-' || to_char(new.month, 'YYYYMM') || '-' ||
      lpad(nextval('public.voucher_number_seq')::text, 6, '0');
  end if;
  return new;
end;
$$;

create trigger trg_generate_voucher_number
  before insert on public.fee_vouchers
  for each row execute function public.generate_voucher_number();

-- ----------------------------------------------------------------------------
-- discounts: applied per voucher (manual, one-off), not recurring
-- ----------------------------------------------------------------------------
create type public.discount_type as enum ('percentage', 'fixed');

create table public.discounts (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.fee_vouchers(id) on delete cascade,
  type public.discount_type not null,
  value numeric(12,2) not null,
  reason text,
  applied_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index idx_discounts_voucher on public.discounts(voucher_id);

-- ----------------------------------------------------------------------------
-- installment_plans / installments: admin can split a voucher's total into
-- installments
-- ----------------------------------------------------------------------------
create type public.installment_plan_status as enum ('pending_approval', 'approved', 'rejected', 'completed');
create type public.installment_status as enum ('pending', 'paid', 'overdue');

create table public.installment_plans (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.fee_vouchers(id) on delete cascade,
  total_amount numeric(12,2) not null,
  number_of_installments int not null check (number_of_installments >= 2),
  status public.installment_plan_status not null default 'pending_approval',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_installment_plans_updated_at
  before update on public.installment_plans
  for each row execute function public.set_updated_at();

create table public.installments (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.installment_plans(id) on delete cascade,
  amount numeric(12,2) not null,
  due_date date not null,
  status public.installment_status not null default 'pending',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_installments_plan on public.installments(plan_id);

-- ----------------------------------------------------------------------------
-- payment_screenshots: parent-submitted proof of payment, admin-reviewed
-- ----------------------------------------------------------------------------
create type public.payment_status as enum ('pending', 'approved', 'rejected');

create table public.payment_screenshots (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.fee_vouchers(id) on delete cascade,
  screenshot_url text not null,
  transaction_id text,
  bank_name text,
  payment_date date not null default current_date,
  notes text,
  status public.payment_status not null default 'pending',
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_payments_voucher on public.payment_screenshots(voucher_id);
create index idx_payments_status on public.payment_screenshots(status);

-- ----------------------------------------------------------------------------
-- receipts: generated once a payment_screenshot is approved
-- ----------------------------------------------------------------------------
create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique,
  voucher_id uuid not null references public.fee_vouchers(id) on delete cascade,
  payment_id uuid not null references public.payment_screenshots(id) on delete cascade,
  amount numeric(12,2) not null,
  issue_date date not null default current_date,
  pdf_url text,
  created_at timestamptz not null default now()
);

create index idx_receipts_voucher on public.receipts(voucher_id);

create sequence if not exists public.receipt_number_seq;

create or replace function public.generate_receipt_number()
returns trigger
language plpgsql
as $$
begin
  if new.receipt_number is null then
    new.receipt_number := 'RC-' || to_char(now(), 'YYYYMM') || '-' ||
      lpad(nextval('public.receipt_number_seq')::text, 6, '0');
  end if;
  return new;
end;
$$;

create trigger trg_generate_receipt_number
  before insert on public.receipts
  for each row execute function public.generate_receipt_number();

-- ----------------------------------------------------------------------------
-- student_ledger: running financial history per student (charges, payments,
-- discounts, late fees) independent of which enrollment/session they were in
-- ----------------------------------------------------------------------------
create type public.ledger_entry_type as enum ('charge', 'payment', 'discount', 'late_fee', 'adjustment');

create table public.student_ledger (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  entry_type public.ledger_entry_type not null,
  amount numeric(12,2) not null, -- positive = charge, negative = credit
  balance_after numeric(12,2) not null,
  reference_id uuid, -- id of the related voucher/payment/discount row
  reference_type text, -- 'fee_voucher' | 'payment_screenshot' | 'discount' | ...
  created_at timestamptz not null default now()
);

create index idx_ledger_student on public.student_ledger(student_id, created_at);
