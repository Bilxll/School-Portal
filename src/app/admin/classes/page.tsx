import { listClassesWithSections, listSessions } from "@/app/actions/classes"
import { ClassesManager } from "@/components/admin/classes-manager"

export default async function ClassesPage() {
  const [classes, sessions] = await Promise.all([listClassesWithSections(), listSessions()])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Classes</h1>
        <p className="text-muted-foreground text-sm">Manage classes and sections for the current session.</p>
      </div>
      <ClassesManager classes={classes} sessions={sessions} />
    </div>
  )
}
