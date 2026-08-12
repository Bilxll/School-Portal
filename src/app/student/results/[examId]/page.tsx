import { notFound } from "next/navigation"
import { getMyReportCard } from "@/app/actions/academics"
import { PrintReceiptButton } from "@/components/print-receipt-button"

export default async function StudentReportCardPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params
  const reportCard = await getMyReportCard(examId) as unknown as {
    total: number
    percentage: number
    grade: string
    position: number | null
    exams: { name: string } | null
    student_enrollments: {
      classes: { name: string } | null
      sections: { name: string } | null
    } | null
  } | null

  if (!reportCard) notFound()

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6 print:mx-0">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="text-lg font-semibold">Report Card</h1>
        <PrintReceiptButton />
      </div>

      <div className="rounded-lg border p-8 print:border-none">
        <div className="mb-6 border-b pb-4 text-center">
          <p className="text-lg font-bold">School Management Portal</p>
          <p className="text-muted-foreground text-sm">{reportCard.exams?.name}</p>
          <p className="text-muted-foreground text-sm">
            {reportCard.student_enrollments?.classes?.name} - {reportCard.student_enrollments?.sections?.name}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="rounded-md border p-4">
            <p className="text-muted-foreground text-xs">Total Marks</p>
            <p className="text-2xl font-bold">{reportCard.total}</p>
          </div>
          <div className="rounded-md border p-4">
            <p className="text-muted-foreground text-xs">Percentage</p>
            <p className="text-2xl font-bold">{reportCard.percentage}%</p>
          </div>
          <div className="rounded-md border p-4">
            <p className="text-muted-foreground text-xs">Grade</p>
            <p className="text-2xl font-bold">{reportCard.grade}</p>
          </div>
          <div className="rounded-md border p-4">
            <p className="text-muted-foreground text-xs">Class Position</p>
            <p className="text-2xl font-bold">{reportCard.position ?? "—"}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
