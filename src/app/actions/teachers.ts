"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"
import type { FormActionResult } from "@/lib/action-types"

export interface TeacherListItem {
  id: string
  full_name: string
  status: string
  photo_url: string | null
  phone: string | null
  qualification: string | null
  assigned_classes: string[]
}

export async function listTeachers(params: {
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
    .from("teachers")
    .select(
      `id, full_name, status, photo_url, phone, qualification,
       teacher_class_assignments(classes(name), sections(name), academic_sessions(is_current))`,
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to)

  if (params.search) {
    query = query.ilike("full_name", `%${params.search}%`)
  }
  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status as "active" | "inactive")
  }

  const { data, error, count } = await query as unknown as {
    data: Array<{
      id: string
      full_name: string
      status: string
      photo_url: string | null
      phone: string | null
      qualification: string | null
      teacher_class_assignments: Array<{
        classes: { name: string } | null
        sections: { name: string } | null
        academic_sessions: { is_current: boolean } | null
      }> | null
    }> | null
    error: { message: string } | null
    count: number | null
  }
  if (error || !data) return { teachers: [] as TeacherListItem[], total: 0 }

  const teachers: TeacherListItem[] = data.map((row) => ({
    id: row.id,
    full_name: row.full_name,
    status: row.status,
    photo_url: row.photo_url,
    phone: row.phone,
    qualification: row.qualification,
    assigned_classes: (row.teacher_class_assignments ?? [])
      .filter((a) => a.academic_sessions?.is_current)
      .map((a) => `${a.classes?.name ?? ""} ${a.sections?.name ?? ""}`.trim()),
  }))

  return { teachers, total: count ?? 0 }
}

export async function getTeacher(id: string) {
  await requireRole("admin")
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("teachers")
    .select(
      `*, teacher_class_assignments(*, classes(name), sections(name), academic_sessions(name, is_current))`
    )
    .eq("id", id)
    .single() as unknown as {
      data: {
        id: string
        user_id: string | null
        full_name: string
        phone: string | null
        whatsapp: string | null
        photo_url: string | null
        qualification: string | null
        status: "active" | "inactive"
        teacher_class_assignments: Array<{
          id: string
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

const createTeacherSchema = z.object({
  fullName: z.string().min(2, "Enter the teacher's full name"),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  qualification: z.string().optional(),
  joiningDate: z.string().optional(),
})

export async function createTeacherAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")

  const parsed = createTeacherSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.from("teachers").insert({
    full_name: v.fullName,
    phone: v.phone || null,
    whatsapp: v.whatsapp || null,
    qualification: v.qualification || null,
    joining_date: v.joiningDate || undefined,
  })

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/teachers")
  return { error: null, success: true }
}

const updateTeacherSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  qualification: z.string().optional(),
  status: z.enum(["active", "inactive"]),
})

export async function updateTeacherAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")

  const parsed = updateTeacherSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  const supabase = await createClient()
  const { error } = await supabase
    .from("teachers")
    .update({
      full_name: v.fullName,
      phone: v.phone || null,
      whatsapp: v.whatsapp || null,
      qualification: v.qualification || null,
      status: v.status,
    })
    .eq("id", v.id)

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/teachers")
  revalidatePath(`/admin/teachers/${v.id}`)
  return { error: null, success: true }
}

// Assigns a teacher as homeroom teacher for a class/section for a session.
// One teacher per class/section/session (enforced by a unique constraint) —
// assigning a new teacher to an already-assigned class/section will fail
// with a clear conflict rather than silently double-booking it.
export async function assignTeacherToClassAction(input: {
  teacherId: string
  classId: string
  sectionId: string
  sessionId: string
}): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()

  const { error } = await supabase.from("teacher_class_assignments").insert({
    teacher_id: input.teacherId,
    class_id: input.classId,
    section_id: input.sectionId,
    session_id: input.sessionId,
  })

  if (error) {
    const message = error.code === "23505"
      ? "This class/section already has a homeroom teacher for this session."
      : error.message
    return { error: message, success: false }
  }

  revalidatePath("/admin/teachers")
  revalidatePath("/admin/classes")
  return { error: null, success: true }
}

export async function removeTeacherAssignmentAction(assignmentId: string): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()
  const { error } = await supabase.from("teacher_class_assignments").delete().eq("id", assignmentId)

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/teachers")
  revalidatePath("/admin/classes")
  return { error: null, success: true }
}

// ============================================================================
// Teacher: their own assigned class roster (for /teacher/classes)
// ============================================================================
export interface MyClassRoster {
  assignment_id: string
  class_name: string
  section_name: string
  session_name: string
  students: Array<{ id: string; full_name: string; admission_number: string; photo_url: string | null }>
}

export async function getMyClasses(): Promise<MyClassRoster[]> {
  const user = await requireRole("teacher")
  const supabase = await createClient()

  const { data: assignments } = await supabase
    .from("teacher_class_assignments")
    .select("id, class_id, section_id, session_id, classes(name), sections(name), academic_sessions(name, is_current)")
    .eq("teacher_id", user.profileId ?? "") as unknown as {
      data: Array<{
        id: string
        class_id: string
        section_id: string
        session_id: string
        classes: { name: string } | null
        sections: { name: string } | null
        academic_sessions: { name: string; is_current: boolean } | null
      }> | null
    }

  const current = (assignments ?? []).filter((a) => a.academic_sessions?.is_current)
  if (current.length === 0) return []

  const rosters: MyClassRoster[] = []
  for (const a of current) {
    const { data: enrollments } = await supabase
      .from("student_enrollments")
      .select("students(id, full_name, admission_number, photo_url)")
      .eq("class_id", a.class_id)
      .eq("section_id", a.section_id)
      .eq("session_id", a.session_id) as unknown as {
        data: Array<{ students: { id: string; full_name: string; admission_number: string; photo_url: string | null } | null }> | null
      }

    rosters.push({
      assignment_id: a.id,
      class_name: a.classes?.name ?? "",
      section_name: a.sections?.name ?? "",
      session_name: a.academic_sessions?.name ?? "",
      students: (enrollments ?? []).map((e) => e.students).filter((s): s is NonNullable<typeof s> => s !== null),
    })
  }

  return rosters
}
