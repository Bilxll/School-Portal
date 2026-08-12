import { GraduationCap, Users, Wallet, ClipboardCheck } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  const [{ count: studentCount }, { count: teacherCount }] = await Promise.all([
    supabase.from("students").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("teachers").select("id", { count: "exact", head: true }).eq("status", "active"),
  ])

  const stats = [
    { label: "Total Students", value: studentCount ?? 0, icon: GraduationCap },
    { label: "Total Teachers", value: teacherCount ?? 0, icon: Users },
    { label: "Fees Collected Today", value: "—", icon: Wallet },
    { label: "Pending Verifications", value: "—", icon: ClipboardCheck },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Admin Dashboard</h1>
        <p className="text-muted-foreground text-sm">Overview of school operations.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-0">
              <CardTitle className="text-muted-foreground text-sm font-normal">{s.label}</CardTitle>
              <s.icon className="text-muted-foreground size-4" />
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{s.value}</CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Coming up</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          Fee collection stats, payment verification queue, and activity charts will appear here
          once the Fee Management module is built.
        </CardContent>
      </Card>
    </div>
  )
}
