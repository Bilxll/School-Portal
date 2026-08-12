"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronDown, ChevronRight, FileText, GraduationCap } from "lucide-react"
import { getMyExamResults } from "@/app/actions/academics"
import type { MyExamSummary, MySubjectResult } from "@/app/actions/academics"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export function ExamsList({ exams }: { exams: MyExamSummary[] }) {
  if (exams.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <GraduationCap className="text-muted-foreground size-8" />
        <p className="font-medium">No results yet</p>
        <p className="text-muted-foreground text-sm">Your exam results will appear here once entered.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {exams.map((exam) => (
        <ExamRow key={exam.exam_id} exam={exam} />
      ))}
    </div>
  )
}

function ExamRow({ exam }: { exam: MyExamSummary }) {
  const [expanded, setExpanded] = React.useState(false)
  const [subjects, setSubjects] = React.useState<MySubjectResult[] | null>(null)

  function toggle() {
    setExpanded((e) => !e)
    if (!subjects) getMyExamResults(exam.exam_id).then(setSubjects)
  }

  return (
    <Card>
      <CardContent>
        <button onClick={toggle} className="flex w-full items-center justify-between text-left">
          <div className="flex items-center gap-2">
            {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
            <span className="font-medium">{exam.exam_name}</span>
            <span className="text-muted-foreground text-sm">{exam.start_date}</span>
          </div>
          <div className="flex items-center gap-2">
            {exam.has_report_card && (
              <Badge variant="success">Report card ready</Badge>
            )}
          </div>
        </button>

        {expanded && (
          <div className="mt-4 flex flex-col gap-3">
            {!subjects ? (
              <p className="text-muted-foreground text-sm">Loading…</p>
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Subject</TableHead>
                      <TableHead>Marks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subjects.map((s, i) => (
                      <TableRow key={i}>
                        <TableCell>{s.subject_name}</TableCell>
                        <TableCell>{s.marks_obtained} / {s.total_marks}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {exam.has_report_card && (
              <Button asChild size="sm" variant="outline" className="self-start">
                <Link href={`/student/results/${exam.exam_id}`}>
                  <FileText /> View Report Card
                </Link>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
