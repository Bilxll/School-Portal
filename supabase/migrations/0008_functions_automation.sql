-- ============================================================================
-- 0008_functions_automation.sql
-- Automation: daily late-fee calculation (scheduled via pg_cron) and the
-- payment-approval workflow (receipt + ledger + voucher status).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- apply_late_fees(): runs daily. Finds unpaid/overdue vouchers past their
-- due_date (+ grace period from school_settings.late_fee_rules), applies the
-- configured late fee once per voucher, and logs the charge to the ledger.
-- This function is the body of the scheduled Edge Function / pg_cron job —
-- keeping the actual math in SQL means it can be triggered from either.
-- ----------------------------------------------------------------------------
create or replace function public.apply_late_fees()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rules jsonb;
  v_grace_days int;
  v_fee_type text;
  v_fee_amount numeric;
  v_voucher record;
  v_student_id uuid;
  v_new_balance numeric;
begin
  select late_fee_rules into v_rules from public.school_settings limit 1;
  v_grace_days := coalesce((v_rules->>'grace_period_days')::int, 5);
  v_fee_type := coalesce(v_rules->>'type', 'flat');
  v_fee_amount := coalesce((v_rules->>'amount')::numeric, 0);

  if v_fee_amount <= 0 then
    return; -- no late fee configured
  end if;

  for v_voucher in
    select fv.*
    from public.fee_vouchers fv
    where fv.status in ('unpaid', 'overdue')
      and fv.due_date + (v_grace_days || ' days')::interval < now()
      and fv.late_fee = 0 -- only apply once
  loop
    update public.fee_vouchers
      set late_fee = v_fee_amount,
          total_amount = total_amount + v_fee_amount,
          status = 'overdue'
      where id = v_voucher.id;

    select se.student_id into v_student_id
      from public.student_enrollments se
      where se.id = v_voucher.enrollment_id;

    select coalesce(sum(amount), 0) into v_new_balance
      from public.student_ledger where student_id = v_student_id;
    v_new_balance := v_new_balance + v_fee_amount;

    insert into public.student_ledger (student_id, entry_type, amount, balance_after, reference_id, reference_type)
    values (v_student_id, 'late_fee', v_fee_amount, v_new_balance, v_voucher.id, 'fee_voucher');
  end loop;
end;
$$;

-- Schedule it daily at 02:00, if pg_cron is available (Supabase projects have
-- it by default on paid tiers; wrapped in a guard so this migration doesn't
-- fail on projects without it).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'apply-late-fees-daily',
      '0 2 * * *',
      $cron$select public.apply_late_fees();$cron$
    );
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- Payment approval workflow: when admin flips a payment_screenshot to
-- 'approved', automatically generate a receipt, mark the voucher paid, and
-- log the payment to the ledger. Rejections just update reviewed_at/by —
-- the app layer is responsible for sending the WhatsApp notification either
-- way (that's an external API call, not something SQL should own).
-- ----------------------------------------------------------------------------
create or replace function public.handle_payment_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_voucher public.fee_vouchers%rowtype;
  v_student_id uuid;
  v_new_balance numeric;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    select * into v_voucher from public.fee_vouchers where id = new.voucher_id;

    insert into public.receipts (voucher_id, payment_id, amount)
    values (new.voucher_id, new.id, v_voucher.total_amount);

    update public.fee_vouchers set status = 'paid' where id = new.voucher_id;

    select se.student_id into v_student_id
      from public.student_enrollments se where se.id = v_voucher.enrollment_id;

    select coalesce(sum(amount), 0) into v_new_balance
      from public.student_ledger where student_id = v_student_id;
    v_new_balance := v_new_balance - v_voucher.total_amount;

    insert into public.student_ledger (student_id, entry_type, amount, balance_after, reference_id, reference_type)
    values (v_student_id, 'payment', -v_voucher.total_amount, v_new_balance, new.id, 'payment_screenshot');
  end if;

  return new;
end;
$$;

create trigger trg_handle_payment_review
  after update on public.payment_screenshots
  for each row execute function public.handle_payment_review();
