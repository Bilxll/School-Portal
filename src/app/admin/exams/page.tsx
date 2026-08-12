import Link from "next/link"
import { ClipboardList } from "lucide-react"
import { listExams } from "@/app/actions/academics"
import { listClassesWithSections, listSessions } from "@/app/actions/classes"
import { AddExamDialog } from "@/components/admin/add-exam-dialog"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default async function ExamsPage() {
  const [exams, sessions] = await Promise.all([listExams(), listSessions()])
  const currentSession = sessions.find((s) => s.is_current) ?? sessions[0]
  const classes = currentSession ? await listClassesWithSections(currentSession.id) : []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold">Examinations</h1>
          <p className="text-muted-foreground text-sm">Create exams, then generate and publish report cards.</p>
        </div>
        {currentSession && <AddExamDialog classes={classes} sessionId={currentSession.id} />}
      </div>

      {exams.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
          <ClipboardList className="text-muted-foreground size-8" />
          <p className="font-medium">No exams yet</p>
          <p className="text-muted-foreground text-sm">Add an exam to get started.</p>
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Exam</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Results entered</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exams.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <Link href={`/admin/exams/${e.id}`} className="font-medium hover:underline">{e.name}</Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{e.class_name ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{e.start_date} – {e.end_date}</TableCell>
                  <TableCell>{e.results_count}</TableCell>
                  <TableCell>
                    {e.published ? (
                      <Badge variant="success">Published</Badge>
                    ) : e.report_cards_count > 0 ? (
                      <Badge variant="secondary">Generated</Badge>
                    ) : (
                      <Badge variant="outline">Not generated</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
