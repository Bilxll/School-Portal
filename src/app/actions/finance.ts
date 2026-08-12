"use server"

import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"

function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10)
}
function today() {
  return new Date().toISOString().slice(0, 10)
}
function daysBetween(a: string, b: string) {
  return Math.floor((new Date(b).getTime() - new Date(a).getTime()) / 86400000)
}

// ============================================================================
// Summary cards
// ============================================================================
export interface FinanceSummary {
  revenueToday: number
  revenueThisMonth: number
  outstanding: number
  pendingVerifications: number
  discountsThisMonth: number
  lateFeesThisMonth: number
}

export async function getFinanceSummary(): Promise<FinanceSummary> {
  await requireRole("admin")
  const supabase = await createClient()

  const [
    { data: todayReceipts },
    { data: monthReceipts },
    { data: outstandingVouchers },
    { count: pendingCount },
    { data: monthDiscounts },
    { data: monthVouchersWithLateFee },
  ] = await Promise.all([
    supabase.from("receipts").select("amount").eq("issue_date", today()),
    supabase.from("receipts").select("amount").gte("issue_date", startOfMonth()),
    supabase.from("fee_vouchers").select("total_amount").in("status", ["unpaid", "overdue", "pending_verification"]),
    supabase.from("payment_screenshots").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("discounts").select("value, type").gte("created_at", startOfMonth()),
    supabase.from("fee_vouchers").select("late_fee").gt("late_fee", 0).gte("updated_at", startOfMonth()),
  ])

  const sum = (rows: Array<{ amount: number }> | null) => (rows ?? []).reduce((s, r) => s + r.amount, 0)

  return {
    revenueToday: sum(todayReceipts),
    revenueThisMonth: sum(monthReceipts),
    outstanding: (outstandingVouchers ?? []).reduce((s, v) => s + v.total_amount, 0),
    pendingVerifications: pendingCount ?? 0,
    discountsThisMonth: (monthDiscounts ?? []).reduce((s, d) => s + d.value, 0),
    lateFeesThisMonth: (monthVouchersWithLateFee ?? []).reduce((s, v) => s + v.late_fee, 0),
  }
}

// ============================================================================
// Charts
// ============================================================================
export interface MonthlyRevenuePoint {
  month: string
  revenue: number
}

export async function getRevenueSeries(monthsBack = 6): Promise<MonthlyRevenuePoint[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const since = new Date()
  since.setMonth(since.getMonth() - (monthsBack - 1), 1)

  const { data } = await supabase
    .from("receipts")
    .select("amount, issue_date")
    .gte("issue_date", since.toISOString().slice(0, 10))

  const buckets = new Map<string, number>()
  for (let i = 0; i < monthsBack; i++) {
    const d = new Date(since)
    d.setMonth(d.getMonth() + i)
    buckets.set(d.toISOString().slice(0, 7), 0)
  }

  for (const row of data ?? []) {
    const key = row.issue_date.slice(0, 7)
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + row.amount)
  }

  return Array.from(buckets.entries()).map(([month, revenue]) => ({
    month: new Date(month + "-01").toLocaleDateString(undefined, { month: "short", year: "2-digit" }),
    revenue,
  }))
}

export interface ClassRevenuePoint {
  className: string
  revenue: number
}

export async function getRevenueByClass(): Promise<ClassRevenuePoint[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data } = await supabase
    .from("receipts")
    .select("amount, fee_vouchers(student_enrollments(classes(name)))")
    .gte("issue_date", startOfMonth()) as unknown as {
      data: Array<{
        amount: number
        fee_vouchers: { student_enrollments: { classes: { name: string } | null } | null } | null
      }> | null
    }

  const totals = new Map<string, number>()
  for (const row of data ?? []) {
    const name = row.fee_vouchers?.student_enrollments?.classes?.name ?? "Unassigned"
    totals.set(name, (totals.get(name) ?? 0) + row.amount)
  }

  return Array.from(totals.entries()).map(([className, revenue]) => ({ className, revenue }))
}

export interface StatusCount {
  status: string
  count: number
}

export async function getPaymentStatusCounts(): Promise<StatusCount[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data } = await supabase.from("fee_vouchers").select("status")
  const counts = new Map<string, number>()
  for (const row of data ?? []) counts.set(row.status, (counts.get(row.status) ?? 0) + 1)

  return Array.from(counts.entries()).map(([status, count]) => ({ status, count }))
}

// ============================================================================
// Reports
// ============================================================================
export interface OutstandingRow {
  voucher_number: string
  student_name: string
  class_name: string | null
  due_date: string
  total_amount: number
  status: string
  days_late: number
}

export async function getOutstandingReport(): Promise<OutstandingRow[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data } = await supabase
    .from("fee_vouchers")
    .select(
      `voucher_number, due_date, total_amount, status,
       student_enrollments(classes(name), students(full_name))`
    )
    .in("status", ["unpaid", "overdue", "pending_verification"])
    .order("due_date") as unknown as {
      data: Array<{
        voucher_number: string
        due_date: string
        total_amount: number
        status: string
        student_enrollments: { classes: { name: string } | null; students: { full_name: string } | null } | null
      }> | null
    }

  const now = today()
  return (data ?? []).map((row) => ({
    voucher_number: row.voucher_number,
    student_name: row.student_enrollments?.students?.full_name ?? "Unknown",
    class_name: row.student_enrollments?.classes?.name ?? null,
    due_date: row.due_date,
    total_amount: row.total_amount,
    status: row.status,
    days_late: Math.max(0, daysBetween(row.due_date, now)),
  }))
}

export interface DefaulterGroup {
  bucket: "1-7 days" | "8-30 days" | "30+ days"
  rows: OutstandingRow[]
}

export async function getDefaulterReport(): Promise<DefaulterGroup[]> {
  const outstanding = await getOutstandingReport()
  const late = outstanding.filter((r) => r.days_late > 0)

  return [
    { bucket: "1-7 days", rows: late.filter((r) => r.days_late <= 7) },
    { bucket: "8-30 days", rows: late.filter((r) => r.days_late > 7 && r.days_late <= 30) },
    { bucket: "30+ days", rows: late.filter((r) => r.days_late > 30) },
  ]
}

export interface CollectionRow {
  receipt_number: string
  student_name: string
  voucher_number: string
  amount: number
  issue_date: string
}

export async function getCollectionsReport(startDate: string, endDate: string): Promise<CollectionRow[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data } = await supabase
    .from("receipts")
    .select(
      `receipt_number, amount, issue_date,
       fee_vouchers(voucher_number, student_enrollments(students(full_name)))`
    )
    .gte("issue_date", startDate)
    .lte("issue_date", endDate)
    .order("issue_date", { ascending: false }) as unknown as {
      data: Array<{
        receipt_number: string
        amount: number
        issue_date: string
        fee_vouchers: {
          voucher_number: string
          student_enrollments: { students: { full_name: string } | null } | null
        } | null
      }> | null
    }

  return (data ?? []).map((row) => ({
    receipt_number: row.receipt_number,
    student_name: row.fee_vouchers?.student_enrollments?.students?.full_name ?? "Unknown",
    voucher_number: row.fee_vouchers?.voucher_number ?? "",
    amount: row.amount,
    issue_date: row.issue_date,
  }))
}

export interface DiscountRow {
  student_name: string
  voucher_number: string
  type: string
  value: number
  reason: string | null
  created_at: string
}

export async function getDiscountsReport(startDate: string, endDate: string): Promise<DiscountRow[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data } = await supabase
    .from("discounts")
    .select(
      `type, value, reason, created_at,
       fee_vouchers(voucher_number, student_enrollments(students(full_name)))`
    )
    .gte("created_at", startDate)
    .lte("created_at", endDate + "T23:59:59")
    .order("created_at", { ascending: false }) as unknown as {
      data: Array<{
        type: string
        value: number
        reason: string | null
        created_at: string
        fee_vouchers: {
          voucher_number: string
          student_enrollments: { students: { full_name: string } | null } | null
        } | null
      }> | null
    }

  return (data ?? []).map((row) => ({
    student_name: row.fee_vouchers?.student_enrollments?.students?.full_name ?? "Unknown",
    voucher_number: row.fee_vouchers?.voucher_number ?? "",
    type: row.type,
    value: row.value,
    reason: row.reason,
    created_at: row.created_at,
  }))
}

export interface InstallmentPlanRow {
  voucher_number: string
  student_name: string
  total_amount: number
  number_of_installments: number
  paid_count: number
  status: string
}

export async function getInstallmentsReport(): Promise<InstallmentPlanRow[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data } = await supabase
    .from("installment_plans")
    .select(
      `total_amount, number_of_installments, status,
       installments(status),
       fee_vouchers(voucher_number, student_enrollments(students(full_name)))`
    ) as unknown as {
      data: Array<{
        total_amount: number
        number_of_installments: number
        status: string
        installments: Array<{ status: string }> | null
        fee_vouchers: {
          voucher_number: string
          student_enrollments: { students: { full_name: string } | null } | null
        } | null
      }> | null
    }

  return (data ?? []).map((row) => ({
    voucher_number: row.fee_vouchers?.voucher_number ?? "",
    student_name: row.fee_vouchers?.student_enrollments?.students?.full_name ?? "Unknown",
    total_amount: row.total_amount,
    number_of_installments: row.number_of_installments,
    paid_count: (row.installments ?? []).filter((i) => i.status === "paid").length,
    status: row.status,
  }))
}

export interface LedgerRow {
  entry_type: string
  amount: number
  balance_after: number
  reference_type: string | null
  created_at: string
}

export async function getStudentLedgerReport(studentId: string): Promise<LedgerRow[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data } = await supabase
    .from("student_ledger")
    .select("entry_type, amount, balance_after, reference_type, created_at")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })

  return data ?? []
}

export async function searchStudentsForLedger(query: string) {
  await requireRole("admin")
  if (!query || query.length < 2) return []
  const supabase = await createClient()

  const { data } = await supabase
    .from("students")
    .select("id, full_name, admission_number")
    .or(`full_name.ilike.%${query}%,admission_number.ilike.%${query}%`)
    .limit(10)

  return data ?? []
}
