import { getMyExams } from "@/app/actions/academics"
import { ExamsList } from "@/components/student/exams-list"

export default async function StudentResultsPage() {
  const exams = await getMyExams()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Results</h1>
        <p className="text-muted-foreground text-sm">Your exam results and report cards.</p>
      </div>
      <ExamsList exams={exams} />
    </div>
  )
}
