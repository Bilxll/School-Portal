"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"
import type { FormActionResult } from "@/lib/action-types"

export interface StudentListItem {
  id: string
  admission_number: string
  full_name: string
  status: string
  photo_url: string | null
  class_name: string | null
  section_name: string | null
  parent_name: string | null
}

export interface StudentListResult {
  students: StudentListItem[]
  total: number
}

// ----------------------------------------------------------------------------
// List — search + status filter + pagination, scoped to the current session
// ----------------------------------------------------------------------------
export async function listStudents(params: {
  search?: string
  status?: string
  page?: number
  pageSize?: number
}): Promise<StudentListResult> {
  await requireRole("admin")
  const supabase = await createClient()

  const page = params.page ?? 1
  const pageSize = params.pageSize ?? 10
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = supabase
    .from("students")
    .select(
      `id, admission_number, full_name, status, photo_url,
       parents(father_name, mother_name),
       student_enrollments(
         classes(name), sections(name),
         academic_sessions(is_current)
       )`,
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to)

  if (params.search) {
    query = query.or(
      `full_name.ilike.%${params.search}%,admission_number.ilike.%${params.search}%`
    )
  }
  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status as "active" | "graduated" | "left")
  }

  const { data, error, count } = await query as unknown as {
    data: Array<{
      id: string
      admission_number: string
      full_name: string
      status: string
      photo_url: string | null
      parents: { father_name: string | null; mother_name: string | null } | null
      student_enrollments: Array<{
        classes: { name: string } | null
        sections: { name: string } | null
        academic_sessions: { is_current: boolean } | null
      }> | null
    }> | null
    error: { message: string } | null
    count: number | null
  }

  if (error || !data) {
    return { students: [], total: 0 }
  }

  const students: StudentListItem[] = data.map((row) => {
    const currentEnrollment = row.student_enrollments?.find(
      (e) => e.academic_sessions?.is_current
    )
    return {
      id: row.id,
      admission_number: row.admission_number,
      full_name: row.full_name,
      status: row.status,
      photo_url: row.photo_url,
      class_name: currentEnrollment?.classes?.name ?? null,
      section_name: currentEnrollment?.sections?.name ?? null,
      parent_name: row.parents?.father_name ?? row.parents?.mother_name ?? null,
    }
  })

  return { students, total: count ?? 0 }
}

// ----------------------------------------------------------------------------
// Get one student, with parent + current enrollment, for the detail page
// ----------------------------------------------------------------------------
export async function getStudent(id: string) {
  await requireRole("admin")
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("students")
    .select(
      `*, parents(*),
       student_enrollments(*, classes(name), sections(name), academic_sessions(name, is_current))`
    )
    .eq("id", id)
    .single() as unknown as {
      data: {
        id: string
        user_id: string | null
        admission_number: string
        full_name: string
        dob: string | null
        gender: "male" | "female" | "other" | null
        photo_url: string | null
        parent_id: string
        status: "active" | "graduated" | "left"
        parents: {
          father_name: string | null
          father_whatsapp: string | null
          mother_name: string | null
          mother_whatsapp: string | null
          address: string | null
        } | null
        student_enrollments: Array<{
          id: string
          roll_number: string | null
          classes: { name: string } | null
          sections: { name: string } | null
          academic_sessions: { name: string; is_current: boolean } | null
        }> | null
      } | null
      error: { message: string } | null
    }

  if (error) return null
  return data
}

// ----------------------------------------------------------------------------
// Create — creates (or reuses) a parent, the student, and enrolls them into
// a class/section for the current session, all in one form submission.
// ----------------------------------------------------------------------------
const createStudentSchema = z.object({
  fullName: z.string().min(2, "Enter the student's full name"),
  dob: z.string().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  admissionNumber: z.string().min(1, "Admission number is required"),
  classId: z.string().uuid("Select a class"),
  sectionId: z.string().uuid("Select a section"),
  sessionId: z.string().uuid("Select a session"),
  rollNumber: z.string().optional(),
  // Parent — either link an existing parent or create a new one
  existingParentId: z.string().uuid().optional().or(z.literal("")),
  fatherName: z.string().optional(),
  fatherWhatsapp: z.string().optional(),
  motherName: z.string().optional(),
  motherWhatsapp: z.string().optional(),
  address: z.string().optional(),
})

export type { FormActionResult } from "@/lib/action-types"

export async function createStudentAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")

  const raw = Object.fromEntries(formData.entries())
  const parsed = createStudentSchema.safeParse(raw)

  if (!parsed.success) {
    return {
      error: "Please fix the errors below.",
      success: false,
      fieldErrors: parsed.error.flatten().fieldErrors,
    }
  }

  const v = parsed.data
  const supabase = await createClient()

  let parentId = v.existingParentId || null

  if (!parentId) {
    if (!v.fatherWhatsapp && !v.motherWhatsapp) {
      return {
        error: "Provide at least one parent WhatsApp number, or link an existing parent.",
        success: false,
      }
    }
    const { data: parent, error: parentError } = await supabase
      .from("parents")
      .insert({
        father_name: v.fatherName || null,
        father_whatsapp: v.fatherWhatsapp || null,
        mother_name: v.motherName || null,
        mother_whatsapp: v.motherWhatsapp || null,
        address: v.address || null,
      })
      .select("id")
      .single()

    if (parentError || !parent) {
      return { error: parentError?.message ?? "Could not create parent record.", success: false }
    }
    parentId = parent.id
  }

  const { data: student, error: studentError } = await supabase
    .from("students")
    .insert({
      full_name: v.fullName,
      admission_number: v.admissionNumber,
      dob: v.dob || null,
      gender: v.gender,
      parent_id: parentId,
    })
    .select("id")
    .single()

  if (studentError || !student) {
    return { error: studentError?.message ?? "Could not create student.", success: false }
  }

  const { error: enrollError } = await supabase.from("student_enrollments").insert({
    student_id: student.id,
    session_id: v.sessionId,
    class_id: v.classId,
    section_id: v.sectionId,
    roll_number: v.rollNumber || null,
  })

  if (enrollError) {
    return { error: enrollError.message, success: false }
  }

  revalidatePath("/admin/students")
  return { error: null, success: true }
}

// ----------------------------------------------------------------------------
// Update basic student fields (not enrollment — that's a separate
// "promote/transfer" action so it stays intentional, not a side effect of
// editing a name)
// ----------------------------------------------------------------------------
const updateStudentSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string().min(2),
  dob: z.string().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  status: z.enum(["active", "graduated", "left"]),
})

export async function updateStudentAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")

  const parsed = updateStudentSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()
  const { error } = await supabase
    .from("students")
    .update({ full_name: v.fullName, dob: v.dob || null, gender: v.gender, status: v.status })
    .eq("id", v.id)

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/students")
  revalidatePath(`/admin/students/${v.id}`)
  return { error: null, success: true }
}

// ----------------------------------------------------------------------------
// Search parents by name/whatsapp — powers the "link existing parent"
// combobox for siblings
// ----------------------------------------------------------------------------
export async function searchParents(query: string) {
  await requireRole("admin")
  if (!query || query.length < 2) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from("parents")
    .select("id, father_name, mother_name, father_whatsapp, mother_whatsapp")
    .or(`father_name.ilike.%${query}%,mother_name.ilike.%${query}%`)
    .limit(10)

  return data ?? []
}
