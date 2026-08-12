"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { requireRole, getCurrentUser } from "@/lib/auth/get-current-user"
import type { FormActionResult } from "@/lib/action-types"

export interface DocumentItem {
  id: string
  doc_type: string
  file_url: string
  uploaded_at: string
}

export async function listDocuments(ownerType: "student" | "teacher" | "school", ownerId: string | null): Promise<DocumentItem[]> {
  const supabase = await createClient()

  let query = supabase
    .from("documents")
    .select("id, doc_type, file_url, uploaded_at")
    .eq("owner_type", ownerType)
    .order("uploaded_at", { ascending: false })

  query = ownerId ? query.eq("owner_id", ownerId) : query.is("owner_id", null)

  const { data } = await query
  return data ?? []
}

// Convenience wrapper for the signed-in student/teacher viewing their own docs
export async function listMyDocuments(): Promise<DocumentItem[]> {
  const user = await getCurrentUser()
  if (!user || user.role === "admin" || !user.profileId) return []
  return listDocuments(user.role, user.profileId)
}

const recordDocumentSchema = z.object({
  ownerType: z.enum(["student", "teacher", "school"]),
  ownerId: z.string().uuid().optional().or(z.literal("")),
  docType: z.enum([
    "birth_certificate", "b_form", "parent_cnic", "admission_form",
    "transfer_certificate", "medical_record", "character_certificate",
    "passport", "student_picture", "fee_receipt", "report_card", "other",
  ]),
  fileUrl: z.string().min(1, "Upload a file first"),
})

// The file itself is uploaded client-side straight to Storage (same pattern
// as payment screenshots in Module 6); this just records the metadata row
// once the upload succeeds.
export async function recordDocumentAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  const user = await requireRole("admin")
  const parsed = recordDocumentSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.from("documents").insert({
    owner_type: v.ownerType,
    owner_id: v.ownerId || null,
    doc_type: v.docType,
    file_url: v.fileUrl,
    uploaded_by: user.id,
  })

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/students")
  revalidatePath("/admin/teachers")
  revalidatePath("/student/documents")
  return { error: null, success: true }
}

export async function deleteDocumentAction(id: string): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data: doc } = await supabase.from("documents").select("file_url").eq("id", id).single()
  const { error } = await supabase.from("documents").delete().eq("id", id)
  if (error) return { error: error.message, success: false }

  if (doc) {
    await supabase.storage.from("documents").remove([doc.file_url])
  }

  revalidatePath("/admin/students")
  revalidatePath("/admin/teachers")
  return { error: null, success: true }
}

export async function getSignedDocumentUrl(path: string): Promise<string | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.storage.from("documents").createSignedUrl(path, 60 * 10)
  if (error) return null
  return data.signedUrl
}
