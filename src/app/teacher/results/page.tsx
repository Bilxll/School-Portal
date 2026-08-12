import { getExamsForTeacher } from "@/app/actions/academics"
import { MarksEntry } from "@/components/teacher/marks-entry"

export default async function TeacherResultsPage() {
  const exams = await getExamsForTeacher()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Results</h1>
        <p className="text-muted-foreground text-sm">Enter marks for your assigned class.</p>
      </div>
      <MarksEntry exams={exams} />
    </div>
  )
}
