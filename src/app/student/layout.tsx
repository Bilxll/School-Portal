import { requireRole } from "@/lib/auth/get-current-user"
import { StudentShell } from "@/components/layout/student-shell"

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("student")

  return (
    <StudentShell user={{ name: user.displayName, email: user.email, photoUrl: user.photoUrl }}>
      {children}
    </StudentShell>
  )
}
