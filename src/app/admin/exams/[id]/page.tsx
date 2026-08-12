import { notFound } from "next/navigation"
import { getExam, listReportCards } from "@/app/actions/academics"
import { ExamActions } from "@/components/admin/exam-actions"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

export default async function ExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const exam = await getExam(id)
  if (!exam) notFound()

  const reportCards = await listReportCards(id)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold">{exam.name}</h1>
          <p className="text-muted-foreground text-sm">
            {exam.classes?.name} · {exam.start_date} – {exam.end_date}
          </p>
        </div>
        <ExamActions examId={id} alreadyGenerated={reportCards.length > 0} />
      </div>

      {reportCards.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
          <p className="font-medium">No report cards yet</p>
          <p className="text-muted-foreground text-sm">
            Once teachers enter marks for this exam, generate report cards here.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Position</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Percentage</TableHead>
                <TableHead>Grade</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportCards.map((rc) => (
                <TableRow key={rc.enrollment_id}>
                  <TableCell>{rc.position ?? "—"}</TableCell>
                  <TableCell>{rc.student_name}</TableCell>
                  <TableCell>{rc.total}</TableCell>
                  <TableCell>{rc.percentage}%</TableCell>
                  <TableCell><Badge variant="secondary">{rc.grade}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
