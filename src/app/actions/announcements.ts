"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { requireRole, getCurrentUser } from "@/lib/auth/get-current-user"
import type { FormActionResult } from "@/lib/action-types"

export interface AnnouncementItem {
  id: string
  title: string
  body: string
  type: string
  target_role: string
  created_at: string
}

// Admin: full list, any target
export async function listAnnouncements(): Promise<AnnouncementItem[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data } = await supabase
    .from("announcements")
    .select("id, title, body, type, target_role, created_at")
    .order("created_at", { ascending: false })

  return data ?? []
}

// Any signed-in user: announcements targeted at their role (RLS already
// enforces this — this just skips the extra requireRole check so it works
// for all three roles)
export async function listMyAnnouncements(): Promise<AnnouncementItem[]> {
  const user = await getCurrentUser()
  if (!user) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from("announcements")
    .select("id, title, body, type, target_role, created_at")
    .order("created_at", { ascending: false })
    .limit(50)

  return data ?? []
}

const createAnnouncementSchema = z.object({
  title: z.string().min(2, "Enter a title"),
  body: z.string().min(2, "Enter the announcement body"),
  type: z.enum(["general", "holiday", "emergency", "exam", "fee", "meeting"]),
  targetRole: z.enum(["all", "admin", "teacher", "student"]),
})

export async function createAnnouncementAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  const user = await requireRole("admin")
  const parsed = createAnnouncementSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.from("announcements").insert({
    title: v.title,
    body: v.body,
    type: v.type,
    target_role: v.targetRole,
    created_by: user.id,
  })

  if (error) return { error: error.message, success: false }

  // TODO(WhatsApp): broadcast this announcement to the target audience's
  // registered WhatsApp numbers, per the spec. whatsapp_logs is ready.

  revalidatePath("/admin/announcements")
  return { error: null, success: true }
}

export async function deleteAnnouncementAction(id: string): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()
  const { error } = await supabase.from("announcements").delete().eq("id", id)

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/announcements")
  return { error: null, success: true }
}
