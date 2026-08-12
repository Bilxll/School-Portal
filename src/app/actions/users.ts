"use server"

import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"

interface ActionResult {
  error: string | null
  success: boolean
}

// Creates a Supabase Auth account for a teacher and links it to an existing
// (or new) row in public.teachers. Only the admin can call this — enforced
// both here (requireRole) and by RLS on public.teachers.
export async function createTeacherAccountAction(input: {
  teacherId: string
  email: string
  password: string
}): Promise<ActionResult> {
  await requireRole("admin")

  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { role: "teacher" },
  })

  if (error || !data.user) {
    return { error: error?.message ?? "Could not create the account.", success: false }
  }

  const supabase = await createClient()
  const { error: linkError } = await supabase
    .from("teachers")
    .update({ user_id: data.user.id })
    .eq("id", input.teacherId)

  if (linkError) {
    // Roll back the auth account so we don't leave an orphaned login.
    await admin.auth.admin.deleteUser(data.user.id)
    return { error: linkError.message, success: false }
  }

  revalidatePath("/admin/teachers")
  return { error: null, success: true }
}

// Same idea for a student/parent account.
export async function createStudentAccountAction(input: {
  studentId: string
  email: string
  password: string
}): Promise<ActionResult> {
  await requireRole("admin")

  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { role: "student" },
  })

  if (error || !data.user) {
    return { error: error?.message ?? "Could not create the account.", success: false }
  }

  const supabase = await createClient()
  const { error: linkError } = await supabase
    .from("students")
    .update({ user_id: data.user.id })
    .eq("id", input.studentId)

  if (linkError) {
    await admin.auth.admin.deleteUser(data.user.id)
    return { error: linkError.message, success: false }
  }

  revalidatePath("/admin/students")
  return { error: null, success: true }
}

// Deactivates a login without deleting historical records — flips
// is_active on public.users and bans the auth account. Used for
// teachers/students who leave, and can be reversed.
export async function setAccountActiveAction(input: {
  userId: string
  isActive: boolean
}): Promise<ActionResult> {
  await requireRole("admin")

  const supabase = await createClient()
  const { error } = await supabase
    .from("users")
    .update({ is_active: input.isActive })
    .eq("id", input.userId)

  if (error) return { error: error.message, success: false }

  const admin = createAdminClient()
  await admin.auth.admin.updateUserById(input.userId, {
    ban_duration: input.isActive ? "none" : "876000h", // ~100 years, i.e. indefinite
  })

  revalidatePath("/admin/teachers")
  revalidatePath("/admin/students")
  return { error: null, success: true }
}
