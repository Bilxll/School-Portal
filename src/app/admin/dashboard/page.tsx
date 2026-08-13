import { GraduationCap, Users, Wallet, ClipboardCheck } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { StatCard } from "@/components/shared/stat-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  const [{ count: studentCount }, { count: teacherCount }, { count: pendingCount }] = await Promise.all([
    supabase.from("students").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("teachers").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("payment_screenshots").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ])

  const { data: todayReceipts } = await supabase
    .from("receipts")
    .select("amount")
    .eq("issue_date", new Date().toISOString().slice(0, 10))
  const feesToday = (todayReceipts ?? []).reduce((sum, r) => sum + r.amount, 0)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Admin Dashboard</h1>
        <p className="text-muted-foreground text-sm">Overview of school operations.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Students" value={studentCount ?? 0} icon={GraduationCap} tone="grape" />
        <StatCard label="Total Teachers" value={teacherCount ?? 0} icon={Users} tone="sky" />
        <StatCard
          label="Fees Collected Today"
          value={`Rs. ${feesToday.toLocaleString()}`}
          icon={Wallet}
          tone="mint"
        />
        <StatCard
          label="Pending Verifications"
          value={pendingCount ?? 0}
          icon={ClipboardCheck}
          tone={pendingCount && pendingCount > 0 ? "tangerine" : "sky"}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Quick links</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          Use Fees → Verify Payments for the approval queue, and Reports for revenue charts and
          detailed breakdowns.
        </CardContent>
      </Card>
    </div>
  )
}
