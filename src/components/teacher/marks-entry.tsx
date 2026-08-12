"use client"

import * as React from "react"
import { ClipboardList, Loader2, Save } from "lucide-react"
import { toast } from "sonner"

import { getMarksEntryData, saveMarksAction } from "@/app/actions/academics"
import type { TeacherExam, MarksEntryStudent } from "@/app/actions/academics"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"

export function MarksEntry({ exams }: { exams: TeacherExam[] }) {
  const [examId, setExamId] = React.useState("")
  const [subjectId, setSubjectId] = React.useState("")
  const [subjects, setSubjects] = React.useState<Array<{ id: string; name: string }>>([])
  const [students, setStudents] = React.useState<MarksEntryStudent[] | null>(null)
  const [totalMarks, setTotalMarks] = React.useState("100")
  const [marks, setMarks] = React.useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = React.useState(false)
  const [isSaving, startSaving] = React.useTransition()

  async function handleExamChange(value: string) {
    setExamId(value)
    setSubjectId("")
    setStudents(null)
    setIsLoading(true)
    const data = await getMarksEntryData(value, "")
    setSubjects(data.subjects)
    setIsLoading(false)
  }

  async function handleSubjectChange(value: string) {
    setSubjectId(value)
    setIsLoading(true)
    const data = await getMarksEntryData(examId, value)
    setStudents(data.students)
    const initialMarks: Record<string, string> = {}
    let inferredTotal = totalMarks
    for (const s of data.students) {
      if (s.marks_obtained !== null) initialMarks[s.enrollment_id] = String(s.marks_obtained)
      if (s.total_marks !== null) inferredTotal = String(s.total_marks)
    }
    setMarks(initialMarks)
    setTotalMarks(inferredTotal)
    setIsLoading(false)
  }

  function handleSave() {
    if (!students) return
    const rows = students
      .filter((s) => marks[s.enrollment_id] !== undefined && marks[s.enrollment_id] !== "")
      .map((s) => ({ enrollmentId: s.enrollment_id, marksObtained: Number(marks[s.enrollment_id]) }))

    if (rows.length === 0) {
      toast.error("Enter at least one student's marks first.")
      return
    }

    startSaving(async () => {
      const result = await saveMarksAction({
        examId,
        subjectId,
        totalMarks: Number(totalMarks),
        rows,
      })
      if (result.success) toast.success("Marks saved")
      else toast.error(result.error ?? "Could not save marks.")
    })
  }

  if (exams.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <ClipboardList className="text-muted-foreground size-8" />
        <p className="font-medium">No exams yet</p>
        <p className="text-muted-foreground text-sm">Exams for your assigned class will appear here once the admin creates one.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>Exam</Label>
          <Select value={examId} onValueChange={handleExamChange}>
            <SelectTrigger className="w-56"><SelectValue placeholder="Select exam" /></SelectTrigger>
            <SelectContent>
              {exams.map((e) => <SelectItem key={e.id} value={e.id}>{e.name} — {e.class_name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Subject</Label>
          <Select value={subjectId} onValueChange={handleSubjectChange} disabled={!examId}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Select subject" /></SelectTrigger>
            <SelectContent>
              {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Total marks</Label>
          <Input
            type="number"
            min="1"
            value={totalMarks}
            onChange={(e) => setTotalMarks(e.target.value)}
            className="w-24"
            disabled={!subjectId}
          />
        </div>
        <Button onClick={handleSave} disabled={!subjectId || isSaving || !students}>
          {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
          Save Marks
        </Button>
      </div>

      {isLoading && <Skeleton className="h-64 w-full" />}

      {!isLoading && students && (
        students.length === 0 ? (
          <p className="text-muted-foreground text-sm">No students enrolled in your assigned section for this class.</p>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Admission #</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead className="w-32">Marks obtained</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((s) => (
                  <TableRow key={s.enrollment_id}>
                    <TableCell className="text-muted-foreground">{s.admission_number}</TableCell>
                    <TableCell>{s.full_name}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        max={totalMarks}
                        value={marks[s.enrollment_id] ?? ""}
                        onChange={(e) => setMarks((m) => ({ ...m, [s.enrollment_id]: e.target.value }))}
                        className="w-24"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )
      )}
    </div>
  )
}
