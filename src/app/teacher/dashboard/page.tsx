import Link from "next/link"
import { ClipboardList, Megaphone, School, Users } from "lucide-react"
import { getMyClasses } from "@/app/actions/teachers"
import { getExamsForTeacher } from "@/app/actions/academics"
import { listMyAnnouncements } from "@/app/actions/announcements"
import { StatCard } from "@/components/shared/stat-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export default async function TeacherDashboardPage() {
  const [rosters, exams, announcements] = await Promise.all([
    getMyClasses(),
    getExamsForTeacher(),
    listMyAnnouncements(),
  ])

  const studentCount = rosters.reduce((sum, r) => sum + r.students.length, 0)
  const recentAnnouncements = announcements.slice(0, 3)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Teacher Dashboard</h1>
        <p className="text-muted-foreground text-sm">Your classes and pending tasks.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="My Students" value={studentCount} icon={Users} tone="grape" />
        <StatCard label="Exams to Grade" value={exams.length} icon={ClipboardList} tone="tangerine" />
        <StatCard label="Assigned Classes" value={rosters.length} icon={School} tone="sky" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Megaphone className="size-4" /> Recent Announcements</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {recentAnnouncements.length === 0 ? (
            <p className="text-muted-foreground text-sm">No announcements yet.</p>
          ) : (
            recentAnnouncements.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-3 border-b pb-3 last:border-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-muted-foreground line-clamp-1 text-xs">{a.body}</p>
                </div>
                <Badge variant="outline" className="capitalize">{a.type}</Badge>
              </div>
            ))
          )}
          <Button asChild variant="outline" size="sm" className="self-start">
            <Link href="/teacher/announcements">View all</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
