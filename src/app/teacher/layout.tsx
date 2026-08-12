import { requireRole } from "@/lib/auth/get-current-user"
import { TeacherShell } from "@/components/layout/teacher-shell"

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("teacher")

  return (
    <TeacherShell user={{ name: user.displayName, email: user.email, photoUrl: user.photoUrl }}>
      {children}
    </TeacherShell>
  )
}
