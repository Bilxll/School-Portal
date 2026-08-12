import { requireRole } from "@/lib/auth/get-current-user"
import { AdminShell } from "@/components/layout/admin-shell"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("admin")

  return (
    <AdminShell user={{ name: user.displayName, email: user.email, photoUrl: user.photoUrl }}>
      {children}
    </AdminShell>
  )
}
