import "server-only"
import { createClient } from "@/lib/supabase/server"

export type AppRole = "admin" | "teacher" | "student"

export interface CurrentUser {
  id: string
  email: string
  role: AppRole
  displayName: string
  photoUrl: string | null
  // Present only for teachers/students — the row id in their respective
  // profile table, useful for scoping queries in later modules.
  profileId: string | null
}

// Reads the authenticated user + their role + display profile in one round
// trip. Used by every dashboard layout (server-side) and by any server
// action / route handler that needs to know "who is calling this and what
// are they allowed to do" — RLS is the real enforcement, this is for UI and
// defense-in-depth redirects.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile } = await supabase
    .from("users")
    .select("role, is_active")
    .eq("id", user.id)
    .single()

  if (!profile || !profile.is_active) return null

  let displayName = user.email ?? "User"
  let photoUrl: string | null = null
  let profileId: string | null = null

  if (profile.role === "teacher") {
    const { data: teacher } = await supabase
      .from("teachers")
      .select("id, full_name, photo_url")
      .eq("user_id", user.id)
      .single()
    if (teacher) {
      displayName = teacher.full_name
      photoUrl = teacher.photo_url
      profileId = teacher.id
    }
  } else if (profile.role === "student") {
    const { data: student } = await supabase
      .from("students")
      .select("id, full_name, photo_url")
      .eq("user_id", user.id)
      .single()
    if (student) {
      displayName = student.full_name
      photoUrl = student.photo_url
      profileId = student.id
    }
  } else if (profile.role === "admin") {
    displayName = "Admin"
  }

  return {
    id: user.id,
    email: user.email ?? "",
    role: profile.role as AppRole,
    displayName,
    photoUrl,
    profileId,
  }
}

// Fetches the current user and redirects to /login if they're missing or
// don't hold the expected role. Call this at the top of every dashboard
// layout as a second line of defense alongside middleware.
export async function requireRole(role: AppRole): Promise<CurrentUser> {
  const { redirect } = await import("next/navigation")
  const user = await getCurrentUser()
  if (!user || user.role !== role) {
    redirect("/login")
    // redirect() throws, but TypeScript doesn't know that — this line is
    // unreachable at runtime and exists only to satisfy the return type.
    throw new Error("Unreachable")
  }
  return user
}
