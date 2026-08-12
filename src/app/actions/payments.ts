"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"
import type { FormActionResult } from "@/lib/action-types"

// ============================================================================
// Student: view own vouchers + submit payment proof
// ============================================================================
export interface MyVoucher {
  id: string
  voucher_number: string
  month: string
  due_date: string
  total_amount: number
  status: string
  latest_payment_status: string | null
}

export async function listMyVouchers(): Promise<MyVoucher[]> {
  const user = await requireRole("student")
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("fee_vouchers")
    .select(
      `id, voucher_number, month, due_date, total_amount, status,
       student_enrollments!inner(student_id),
       payment_screenshots(status, created_at)`
    )
    .eq("student_enrollments.student_id", user.profileId ?? "")
    .order("month", { ascending: false }) as unknown as {
      data: Array<{
        id: string
        voucher_number: string
        month: string
        due_date: string
        total_amount: number
        status: string
        payment_screenshots: Array<{ status: string; created_at: string }> | null
      }> | null
      error: { message: string } | null
    }

  if (error || !data) return []

  return data.map((row) => {
    const latest = (row.payment_screenshots ?? []).sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    )[0]
    return {
      id: row.id,
      voucher_number: row.voucher_number,
      month: row.month,
      due_date: row.due_date,
      total_amount: row.total_amount,
      status: row.status,
      latest_payment_status: latest?.status ?? null,
    }
  })
}

const submitPaymentSchema = z.object({
  voucherId: z.string().uuid(),
  screenshotUrl: z.string().min(1, "Upload a screenshot first"),
  transactionId: z.string().optional(),
  bankName: z.string().optional(),
  paymentDate: z.string().min(1, "Select the payment date"),
  notes: z.string().optional(),
})

export async function submitPaymentScreenshotAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("student")
  const parsed = submitPaymentSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()

  const { error } = await supabase.from("payment_screenshots").insert({
    voucher_id: v.voucherId,
    screenshot_url: v.screenshotUrl,
    transaction_id: v.transactionId || null,
    bank_name: v.bankName || null,
    payment_date: v.paymentDate,
    notes: v.notes || null,
  })

  if (error) return { error: error.message, success: false }

  // A voucher with a pending screenshot shows as "pending_verification" so
  // the admin queue and the student's own view both reflect that it's
  // awaiting review, not just sitting unpaid.
  await supabase.from("fee_vouchers").update({ status: "pending_verification" }).eq("id", v.voucherId)

  revalidatePath("/student/fees")
  revalidatePath("/admin/fees/payments")
  return { error: null, success: true }
}

// Returns a short-lived signed URL for a private storage object — used both
// by the student (to preview what they uploaded) and the admin queue (to
// review the screenshot before approving/rejecting).
export async function getSignedScreenshotUrl(path: string): Promise<string | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.storage
    .from("payment-screenshots")
    .createSignedUrl(path, 60 * 10) // 10 minutes

  if (error) return null
  return data.signedUrl
}

// ============================================================================
// Admin: verification queue
// ============================================================================
export interface PendingPayment {
  id: string
  screenshot_url: string
  transaction_id: string | null
  bank_name: string | null
  payment_date: string
  notes: string | null
  created_at: string
  voucher_id: string
  voucher_number: string
  total_amount: number
  student_name: string
}

export async function listPendingPayments(): Promise<PendingPayment[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("payment_screenshots")
    .select(
      `id, screenshot_url, transaction_id, bank_name, payment_date, notes, created_at,
       fee_vouchers(id, voucher_number, total_amount,
         student_enrollments(students(full_name)))`
    )
    .eq("status", "pending")
    .order("created_at", { ascending: true }) as unknown as {
      data: Array<{
        id: string
        screenshot_url: string
        transaction_id: string | null
        bank_name: string | null
        payment_date: string
        notes: string | null
        created_at: string
        fee_vouchers: {
          id: string
          voucher_number: string
          total_amount: number
          student_enrollments: { students: { full_name: string } | null } | null
        } | null
      }> | null
      error: { message: string } | null
    }

  if (error || !data) return []

  return data.map((row) => ({
    id: row.id,
    screenshot_url: row.screenshot_url,
    transaction_id: row.transaction_id,
    bank_name: row.bank_name,
    payment_date: row.payment_date,
    notes: row.notes,
    created_at: row.created_at,
    voucher_id: row.fee_vouchers?.id ?? "",
    voucher_number: row.fee_vouchers?.voucher_number ?? "",
    total_amount: row.fee_vouchers?.total_amount ?? 0,
    student_name: row.fee_vouchers?.student_enrollments?.students?.full_name ?? "Unknown",
  }))
}

export async function approvePaymentAction(paymentId: string): Promise<FormActionResult> {
  const user = await requireRole("admin")
  const supabase = await createClient()

  // The actual receipt generation, voucher status flip, and ledger entry
  // are all handled by the handle_payment_review() DB trigger from Module 2
  // the moment status flips to 'approved' — this action just records who
  // reviewed it and when, and lets the trigger do the rest.
  const { error } = await supabase
    .from("payment_screenshots")
    .update({ status: "approved", reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", paymentId)

  if (error) return { error: error.message, success: false }

  // TODO(WhatsApp): send a payment-confirmation message to both parent
  // numbers here once the WhatsApp Business API integration is wired up.
  // The whatsapp_logs table is ready to record the attempt either way.

  revalidatePath("/admin/fees/payments")
  revalidatePath("/admin/fees/vouchers")
  revalidatePath("/student/fees")
  return { error: null, success: true }
}

const rejectPaymentSchema = z.object({
  paymentId: z.string().uuid(),
  reason: z.string().min(1, "Explain why this payment is being rejected"),
})

export async function rejectPaymentAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  const user = await requireRole("admin")
  const parsed = rejectPaymentSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()

  const { data: payment } = await supabase
    .from("payment_screenshots")
    .select("voucher_id, notes")
    .eq("id", v.paymentId)
    .single()

  const { error } = await supabase
    .from("payment_screenshots")
    .update({
      status: "rejected",
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      notes: `${payment?.notes ? payment.notes + " — " : ""}Rejected: ${v.reason}`,
    })
    .eq("id", v.paymentId)

  if (error) return { error: error.message, success: false }

  if (payment) {
    // Give the voucher back to "unpaid" so the parent knows to try again —
    // it isn't stuck showing "pending verification" forever.
    await supabase.from("fee_vouchers").update({ status: "unpaid" }).eq("id", payment.voucher_id)
  }

  // TODO(WhatsApp): send a payment-rejection message here, same as approval.

  revalidatePath("/admin/fees/payments")
  revalidatePath("/admin/fees/vouchers")
  revalidatePath("/student/fees")
  return { error: null, success: true }
}

// ============================================================================
// Receipts
// ============================================================================
export async function getReceiptForVoucher(voucherId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("receipts")
    .select(
      `*, fee_vouchers(voucher_number, month,
        student_enrollments(classes(name), sections(name), students(full_name, admission_number)))`
    )
    .eq("voucher_id", voucherId)
    .maybeSingle() as unknown as {
      data: {
        id: string
        receipt_number: string
        amount: number
        issue_date: string
        fee_vouchers: {
          voucher_number: string
          month: string
          student_enrollments: {
            classes: { name: string } | null
            sections: { name: string } | null
            students: { full_name: string; admission_number: string } | null
          } | null
        } | null
      } | null
    }

  return data
}
