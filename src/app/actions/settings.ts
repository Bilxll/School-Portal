"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"
import type { FormActionResult } from "@/lib/action-types"

// ============================================================================
// School info (name, contact details, logo)
// ============================================================================
export async function getSchoolSettings() {
  const supabase = await createClient()
  const { data } = await supabase.from("school_settings").select("*").single() as unknown as {
    data: {
      id: string
      school_name: string
      logo_url: string | null
      address: string | null
      phone: string | null
      email: string | null
      website: string | null
      late_fee_rules: unknown
      grading_system: unknown
    } | null
  }
  return data
}

const generalSettingsSchema = z.object({
  schoolName: z.string().min(1, "School name is required"),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
  website: z.string().optional(),
  logoUrl: z.string().optional(),
})

export async function updateGeneralSettingsAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")
  const parsed = generalSettingsSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()
  const { data: settings } = await supabase.from("school_settings").select("id").single()
  if (!settings) return { error: "School settings row not found.", success: false }

  const { error } = await supabase
    .from("school_settings")
    .update({
      school_name: v.schoolName,
      address: v.address || null,
      phone: v.phone || null,
      email: v.email || null,
      website: v.website || null,
      ...(v.logoUrl ? { logo_url: v.logoUrl } : {}),
    })
    .eq("id", settings.id)

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/settings")
  revalidatePath("/", "layout")
  return { error: null, success: true }
}

// ============================================================================
// Grading system — array of { grade, min_percentage }
// ============================================================================
const gradingTierSchema = z.object({
  grade: z.string().min(1),
  minPercentage: z.coerce.number().min(0).max(100),
})

const updateGradingSystemSchema = z.object({
  tiers: z.array(gradingTierSchema).min(1, "Add at least one grade tier"),
})

export type UpdateGradingSystemInput = z.infer<typeof updateGradingSystemSchema>

export async function updateGradingSystemAction(input: UpdateGradingSystemInput): Promise<FormActionResult> {
  await requireRole("admin")
  const parsed = updateGradingSystemSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid grading system.", success: false }
  }

  // Guard against silently-broken grading: every tier needs a unique
  // threshold, or generateReportCardsAction's "highest tier the percentage
  // clears" logic becomes ambiguous.
  const percentages = parsed.data.tiers.map((t) => t.minPercentage)
  if (new Set(percentages).size !== percentages.length) {
    return { error: "Each grade tier needs a unique minimum percentage.", success: false }
  }

  const supabase = await createClient()
  const { data: settings } = await supabase.from("school_settings").select("id").single()
  if (!settings) return { error: "School settings row not found.", success: false }

  const gradingSystem = parsed.data.tiers.map((t) => ({ grade: t.grade, min_percentage: t.minPercentage }))

  const { error } = await supabase
    .from("school_settings")
    .update({ grading_system: gradingSystem })
    .eq("id", settings.id)

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/settings")
  return { error: null, success: true }
}

// ============================================================================
// Late fee rules
// ============================================================================
const lateFeeRulesSchema = z.object({
  gracePeriodDays: z.coerce.number().int().min(0).max(60),
  type: z.enum(["flat", "percentage"]),
  amount: z.coerce.number().min(0),
})

export async function updateLateFeeRulesAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")
  const parsed = lateFeeRulesSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()
  const { data: settings } = await supabase.from("school_settings").select("id, late_fee_rules").single()
  if (!settings) return { error: "School settings row not found.", success: false }

  const { error } = await supabase
    .from("school_settings")
    .update({
      late_fee_rules: {
        ...(settings.late_fee_rules as object),
        grace_period_days: v.gracePeriodDays,
        type: v.type,
        amount: v.amount,
      },
    })
    .eq("id", settings.id)

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/settings")
  return { error: null, success: true }
}

// ============================================================================
// Academic sessions
// ============================================================================
const createSessionSchema = z.object({
  name: z.string().min(4, "e.g. 2027-2028"),
  startDate: z.string().min(1, "Select a start date"),
  endDate: z.string().min(1, "Select an end date"),
})

export async function createSessionAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")
  const parsed = createSessionSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  if (v.endDate <= v.startDate) {
    return { error: "End date must be after the start date.", success: false }
  }

  const supabase = await createClient()
  const { error } = await supabase.from("academic_sessions").insert({
    name: v.name,
    start_date: v.startDate,
    end_date: v.endDate,
  })

  if (error) {
    const message = error.code === "23505" ? "A session with that name already exists." : error.message
    return { error: message, success: false }
  }

  revalidatePath("/admin/settings")
  return { error: null, success: true }
}

export async function setCurrentSessionAction(sessionId: string): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()

  // The Module 2 trg_single_current_session trigger clears is_current on
  // every other row automatically — this is the only write needed.
  const { error } = await supabase.from("academic_sessions").update({ is_current: true }).eq("id", sessionId)

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/settings")
  revalidatePath("/", "layout")
  return { error: null, success: true }
}
