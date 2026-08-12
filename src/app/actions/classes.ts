"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"
import type { FormActionResult } from "@/lib/action-types"

// Everything here is scoped to the current academic session by default —
// classes/sections technically exist per-session (see Module 2 design:
// promotions create fresh rows rather than mutating history).

export async function listSessions() {
  await requireRole("admin")
  const supabase = await createClient()
  const { data } = await supabase
    .from("academic_sessions")
    .select("id, name, is_current, start_date, end_date")
    .order("start_date", { ascending: false })
  return data ?? []
}

export async function listClassesWithSections(sessionId?: string) {
  await requireRole("admin")
  const supabase = await createClient()

  let query = supabase
    .from("classes")
    .select("id, name, session_id, is_archived, sections(id, name)")
    .order("name")

  if (sessionId) {
    query = query.eq("session_id", sessionId)
  } else {
    const { data: current } = await supabase
      .from("academic_sessions")
      .select("id")
      .eq("is_current", true)
      .single()
    if (current) query = query.eq("session_id", current.id)
  }

  const { data, error } = await query as unknown as {
    data: Array<{
      id: string
      name: string
      session_id: string
      is_archived: boolean
      sections: Array<{ id: string; name: string }>
    }> | null
    error: { message: string } | null
  }
  if (error) return []
  return data ?? []
}

const createClassSchema = z.object({
  name: z.string().min(1, "Class name is required"),
  sessionId: z.string().uuid("Select a session"),
})

export async function createClassAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")
  const parsed = createClassSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const supabase = await createClient()
  const { error } = await supabase.from("classes").insert({
    name: parsed.data.name,
    session_id: parsed.data.sessionId,
  })

  if (error) {
    const message = error.code === "23505" ? "This class already exists for that session." : error.message
    return { error: message, success: false }
  }

  revalidatePath("/admin/classes")
  return { error: null, success: true }
}

const createSectionSchema = z.object({
  classId: z.string().uuid(),
  name: z.string().min(1, "Section name is required"),
})

export async function createSectionAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")
  const parsed = createSectionSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const supabase = await createClient()
  const { error } = await supabase.from("sections").insert({
    class_id: parsed.data.classId,
    name: parsed.data.name,
  })

  if (error) {
    const message = error.code === "23505" ? "This section already exists for that class." : error.message
    return { error: message, success: false }
  }

  revalidatePath("/admin/classes")
  return { error: null, success: true }
}

export async function archiveClassAction(classId: string): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()
  const { error } = await supabase.from("classes").update({ is_archived: true }).eq("id", classId)

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/classes")
  return { error: null, success: true }
}
