"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"
import type { FormActionResult } from "@/lib/action-types"

// ============================================================================
// Fee structures — per class, per session
// ============================================================================
export async function listFeeStructures(sessionId?: string) {
  await requireRole("admin")
  const supabase = await createClient()

  let query = supabase
    .from("fee_structures")
    .select("id, class_id, session_id, tuition_fee, transport_fee, effective_from, classes(name)")
    .order("effective_from", { ascending: false })

  if (sessionId) query = query.eq("session_id", sessionId)

  const { data, error } = await query as unknown as {
    data: Array<{
      id: string
      class_id: string
      session_id: string
      tuition_fee: number
      transport_fee: number
      effective_from: string
      classes: { name: string } | null
    }> | null
    error: { message: string } | null
  }

  if (error) return []
  return data ?? []
}

const upsertFeeStructureSchema = z.object({
  classId: z.string().uuid("Select a class"),
  sessionId: z.string().uuid(),
  tuitionFee: z.coerce.number().min(0),
  transportFee: z.coerce.number().min(0),
  effectiveFrom: z.string().min(1, "Effective date is required"),
})

export async function upsertFeeStructureAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")
  const parsed = upsertFeeStructureSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()
  const { error } = await supabase
    .from("fee_structures")
    .upsert(
      {
        class_id: v.classId,
        session_id: v.sessionId,
        tuition_fee: v.tuitionFee,
        transport_fee: v.transportFee,
        effective_from: v.effectiveFrom,
      },
      { onConflict: "class_id,session_id,effective_from" }
    )

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/fees")
  return { error: null, success: true }
}

// ============================================================================
// Voucher generation — bulk, for every active enrollment in a class
// (optionally narrowed to one section) for a given billing month
// ============================================================================
const generateVouchersSchema = z.object({
  classId: z.string().uuid("Select a class"),
  sectionId: z.string().optional(), // empty = all sections of the class
  sessionId: z.string().uuid(),
  month: z.string().min(1, "Select a billing month"), // yyyy-mm-01
  dueDate: z.string().min(1, "Select a due date"),
})

export interface GenerateVouchersResult extends FormActionResult {
  generated?: number
  skipped?: number
}

export async function generateVouchersAction(
  _prevState: GenerateVouchersResult,
  formData: FormData
): Promise<GenerateVouchersResult> {
  await requireRole("admin")
  const parsed = generateVouchersSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()

  // Latest fee structure for this class/session as of the billing month
  const { data: structure } = await supabase
    .from("fee_structures")
    .select("tuition_fee, transport_fee, other_charges")
    .eq("class_id", v.classId)
    .eq("session_id", v.sessionId)
    .lte("effective_from", v.month)
    .order("effective_from", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!structure) {
    return { error: "No fee structure exists for this class yet. Set one up first.", success: false }
  }

  let enrollmentQuery = supabase
    .from("student_enrollments")
    .select("id, student_id, students(status)")
    .eq("class_id", v.classId)
    .eq("session_id", v.sessionId)

  if (v.sectionId) enrollmentQuery = enrollmentQuery.eq("section_id", v.sectionId)

  const { data: enrollments, error: enrollError } = await enrollmentQuery as unknown as {
    data: Array<{ id: string; student_id: string; students: { status: string } | null }> | null
    error: { message: string } | null
  }

  if (enrollError || !enrollments) {
    return { error: enrollError?.message ?? "Could not load enrollments.", success: false }
  }

  const activeEnrollments = enrollments.filter((e) => e.students?.status === "active")
  const otherChargesTotal = Array.isArray(structure.other_charges)
    ? (structure.other_charges as Array<{ amount: number }>).reduce((sum, c) => sum + (c.amount ?? 0), 0)
    : 0

  let generated = 0
  let skipped = 0

  for (const enrollment of activeEnrollments) {
    // Running balance carried forward from the student's ledger
    const { data: lastLedgerEntry } = await supabase
      .from("student_ledger")
      .select("balance_after")
      .eq("student_id", enrollment.student_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    const previousBalance = lastLedgerEntry?.balance_after ?? 0
    const chargeAmount = structure.tuition_fee + structure.transport_fee + otherChargesTotal
    const totalAmount = chargeAmount + previousBalance

    const { data: voucher, error: voucherError } = await supabase
      .from("fee_vouchers")
      .insert({
        enrollment_id: enrollment.id,
        month: v.month,
        due_date: v.dueDate,
        tuition_fee: structure.tuition_fee,
        transport_fee: structure.transport_fee,
        other_charges: otherChargesTotal,
        previous_balance: previousBalance,
        total_amount: totalAmount,
      })
      .select("id")
      .single()

    if (voucherError || !voucher) {
      // Most likely a duplicate (enrollment already has a voucher for this month)
      skipped++
      continue
    }

    await supabase.from("student_ledger").insert({
      student_id: enrollment.student_id,
      entry_type: "charge",
      amount: chargeAmount,
      balance_after: previousBalance + chargeAmount,
      reference_id: voucher.id,
      reference_type: "fee_voucher",
    })

    generated++
  }

  revalidatePath("/admin/fees")
  revalidatePath("/admin/fees/vouchers")

  return {
    error: null,
    success: true,
    generated,
    skipped,
  }
}

// ============================================================================
// Voucher list + detail
// ============================================================================
export interface VoucherListItem {
  id: string
  voucher_number: string
  student_name: string
  class_name: string | null
  section_name: string | null
  month: string
  due_date: string
  total_amount: number
  status: string
}

export async function listVouchers(params: {
  search?: string
  status?: string
  page?: number
  pageSize?: number
}) {
  await requireRole("admin")
  const supabase = await createClient()

  const page = params.page ?? 1
  const pageSize = params.pageSize ?? 10
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = supabase
    .from("fee_vouchers")
    .select(
      `id, voucher_number, month, due_date, total_amount, status,
       student_enrollments(classes(name), sections(name), students(full_name, admission_number))`,
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to)

  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status as "unpaid" | "pending_verification" | "paid" | "overdue" | "cancelled")
  }
  if (params.search) {
    query = query.ilike("voucher_number", `%${params.search}%`)
  }

  const { data, error, count } = await query as unknown as {
    data: Array<{
      id: string
      voucher_number: string
      month: string
      due_date: string
      total_amount: number
      status: string
      student_enrollments: {
        classes: { name: string } | null
        sections: { name: string } | null
        students: { full_name: string; admission_number: string } | null
      } | null
    }> | null
    error: { message: string } | null
    count: number | null
  }

  if (error || !data) return { vouchers: [] as VoucherListItem[], total: 0 }

  const vouchers: VoucherListItem[] = data.map((row) => ({
    id: row.id,
    voucher_number: row.voucher_number,
    student_name: row.student_enrollments?.students?.full_name ?? "Unknown",
    class_name: row.student_enrollments?.classes?.name ?? null,
    section_name: row.student_enrollments?.sections?.name ?? null,
    month: row.month,
    due_date: row.due_date,
    total_amount: row.total_amount,
    status: row.status,
  }))

  return { vouchers, total: count ?? 0 }
}

export async function getVoucher(id: string) {
  await requireRole("admin")
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("fee_vouchers")
    .select(
      `*, discounts(*),
       installment_plans(*, installments(*)),
       student_enrollments(student_id, classes(name), sections(name), students(id, full_name, admission_number))`
    )
    .eq("id", id)
    .single() as unknown as {
      data: {
        id: string
        voucher_number: string
        month: string
        issue_date: string
        due_date: string
        tuition_fee: number
        transport_fee: number
        other_charges: number
        discount_amount: number
        previous_balance: number
        late_fee: number
        total_amount: number
        status: string
        discounts: Array<{ id: string; type: string; value: number; reason: string | null; created_at: string }>
        installment_plans: Array<{
          id: string
          total_amount: number
          number_of_installments: number
          status: string
          installments: Array<{ id: string; amount: number; due_date: string; status: string }>
        }>
        student_enrollments: {
          student_id: string
          classes: { name: string } | null
          sections: { name: string } | null
          students: { id: string; full_name: string; admission_number: string } | null
        } | null
      } | null
      error: { message: string } | null
    }

  if (error) return null
  return data
}

// ============================================================================
// Discounts — per voucher, applied manually
// ============================================================================
const applyDiscountSchema = z.object({
  voucherId: z.string().uuid(),
  type: z.enum(["percentage", "fixed"]),
  value: z.coerce.number().positive("Enter a discount amount"),
  reason: z.string().optional(),
})

export async function applyDiscountAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  const user = await requireRole("admin")
  const parsed = applyDiscountSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()

  const { data: voucher } = await supabase
    .from("fee_vouchers")
    .select("total_amount, discount_amount, enrollment_id")
    .eq("id", v.voucherId)
    .single()

  if (!voucher) return { error: "Voucher not found.", success: false }

  const discountAmount = v.type === "percentage" ? (voucher.total_amount * v.value) / 100 : v.value

  const { error: discountError } = await supabase.from("discounts").insert({
    voucher_id: v.voucherId,
    type: v.type,
    value: v.value,
    reason: v.reason || null,
    applied_by: user.id,
  })

  if (discountError) return { error: discountError.message, success: false }

  const { error: updateError } = await supabase
    .from("fee_vouchers")
    .update({
      discount_amount: voucher.discount_amount + discountAmount,
      total_amount: voucher.total_amount - discountAmount,
    })
    .eq("id", v.voucherId)

  if (updateError) return { error: updateError.message, success: false }

  const { data: enrollment } = await supabase
    .from("student_enrollments")
    .select("student_id")
    .eq("id", voucher.enrollment_id)
    .single()

  if (enrollment) {
    const { data: lastEntry } = await supabase
      .from("student_ledger")
      .select("balance_after")
      .eq("student_id", enrollment.student_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    const runningBalance = (lastEntry?.balance_after ?? 0) - discountAmount

    await supabase.from("student_ledger").insert({
      student_id: enrollment.student_id,
      entry_type: "discount",
      amount: -discountAmount,
      balance_after: runningBalance,
      reference_id: v.voucherId,
      reference_type: "fee_voucher",
    })
  }

  revalidatePath(`/admin/fees/vouchers/${v.voucherId}`)
  return { error: null, success: true }
}

// ============================================================================
// Installment plans — admin splits a voucher's total into N installments
// ============================================================================
const createInstallmentPlanSchema = z.object({
  voucherId: z.string().uuid(),
  numberOfInstallments: z.coerce.number().int().min(2).max(12),
})

export async function createInstallmentPlanAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")
  const parsed = createInstallmentPlanSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()

  const { data: voucher } = await supabase
    .from("fee_vouchers")
    .select("total_amount, due_date")
    .eq("id", v.voucherId)
    .single()

  if (!voucher) return { error: "Voucher not found.", success: false }

  const { data: plan, error: planError } = await supabase
    .from("installment_plans")
    .insert({
      voucher_id: v.voucherId,
      total_amount: voucher.total_amount,
      number_of_installments: v.numberOfInstallments,
      status: "approved", // admin-initiated plans are pre-approved
    })
    .select("id")
    .single()

  if (planError || !plan) return { error: planError?.message ?? "Could not create plan.", success: false }

  const baseAmount = Math.floor((voucher.total_amount / v.numberOfInstallments) * 100) / 100
  const rows = Array.from({ length: v.numberOfInstallments }, (_, i) => {
    const dueDate = new Date(voucher.due_date)
    dueDate.setMonth(dueDate.getMonth() + i)
    const isLast = i === v.numberOfInstallments - 1
    const amount = isLast
      ? voucher.total_amount - baseAmount * (v.numberOfInstallments - 1)
      : baseAmount
    return {
      plan_id: plan.id,
      amount,
      due_date: dueDate.toISOString().slice(0, 10),
    }
  })

  const { error: installmentsError } = await supabase.from("installments").insert(rows)
  if (installmentsError) return { error: installmentsError.message, success: false }

  revalidatePath(`/admin/fees/vouchers/${v.voucherId}`)
  return { error: null, success: true }
}

export async function markInstallmentPaidAction(installmentId: string, voucherId: string): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()

  const { error } = await supabase
    .from("installments")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", installmentId)

  if (error) return { error: error.message, success: false }

  revalidatePath(`/admin/fees/vouchers/${voucherId}`)
  return { error: null, success: true }
}

export async function cancelVoucherAction(voucherId: string): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()

  const { error } = await supabase.from("fee_vouchers").update({ status: "cancelled" }).eq("id", voucherId)
  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/fees/vouchers")
  revalidatePath(`/admin/fees/vouchers/${voucherId}`)
  return { error: null, success: true }
}
