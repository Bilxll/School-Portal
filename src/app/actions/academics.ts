"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"
import type { FormActionResult } from "@/lib/action-types"

function computeGrade(percentage: number, gradingSystem: Array<{ grade: string; min_percentage: number }>) {
  const sorted = [...gradingSystem].sort((a, b) => b.min_percentage - a.min_percentage)
  return sorted.find((tier) => percentage >= tier.min_percentage)?.grade ?? sorted[sorted.length - 1]?.grade ?? "F"
}

// ============================================================================
// Admin: exam creation + listing
// ============================================================================
export interface ExamListItem {
  id: string
  name: string
  class_name: string | null
  start_date: string
  end_date: string
  results_count: number
  report_cards_count: number
  published: boolean
}

export async function listExams(): Promise<ExamListItem[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("exams")
    .select(
      `id, name, start_date, end_date, classes(name),
       exam_results(id), report_cards(id, published_at)`
    )
    .order("start_date", { ascending: false }) as unknown as {
      data: Array<{
        id: string
        name: string
        start_date: string
        end_date: string
        classes: { name: string } | null
        exam_results: Array<{ id: string }> | null
        report_cards: Array<{ id: string; published_at: string | null }> | null
      }> | null
      error: { message: string } | null
    }

  if (error || !data) return []

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    class_name: row.classes?.name ?? null,
    start_date: row.start_date,
    end_date: row.end_date,
    results_count: row.exam_results?.length ?? 0,
    report_cards_count: row.report_cards?.length ?? 0,
    published: (row.report_cards ?? []).some((rc) => rc.published_at !== null),
  }))
}

const createExamSchema = z.object({
  name: z.string().min(2, "Enter an exam name"),
  classId: z.string().uuid("Select a class"),
  sessionId: z.string().uuid(),
  startDate: z.string().min(1, "Select a start date"),
  endDate: z.string().min(1, "Select an end date"),
})

export async function createExamAction(
  _prevState: FormActionResult,
  formData: FormData
): Promise<FormActionResult> {
  await requireRole("admin")
  const parsed = createExamSchema.safeParse(Object.fromEntries(formData.entries()))
  if (!parsed.success) {
    return { error: "Please fix the errors below.", success: false, fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const v = parsed.data
  if (v.endDate < v.startDate) {
    return { error: "End date can't be before the start date.", success: false }
  }

  const supabase = await createClient()
  const { error } = await supabase.from("exams").insert({
    name: v.name,
    class_id: v.classId,
    session_id: v.sessionId,
    start_date: v.startDate,
    end_date: v.endDate,
  })

  if (error) return { error: error.message, success: false }

  revalidatePath("/admin/exams")
  return { error: null, success: true }
}

export async function getExam(examId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("exams")
    .select("*, classes(name, id)")
    .eq("id", examId)
    .single() as unknown as {
      data: {
        id: string
        name: string
        class_id: string
        session_id: string
        start_date: string
        end_date: string
        classes: { name: string; id: string } | null
      } | null
    }
  return data
}

// ============================================================================
// Report card generation (admin) — aggregates exam_results per enrollment,
// computes percentage/grade, ranks within the class, upserts report_cards
// ============================================================================
export async function generateReportCardsAction(examId: string): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data: settings } = await supabase.from("school_settings").select("grading_system").single()
  const gradingSystem = (settings?.grading_system ?? []) as Array<{ grade: string; min_percentage: number }>

  const { data: results } = await supabase
    .from("exam_results")
    .select("enrollment_id, marks_obtained, total_marks")
    .eq("exam_id", examId)

  if (!results || results.length === 0) {
    return { error: "No marks have been entered for this exam yet.", success: false }
  }

  const byEnrollment = new Map<string, { obtained: number; total: number }>()
  for (const r of results) {
    const entry = byEnrollment.get(r.enrollment_id) ?? { obtained: 0, total: 0 }
    entry.obtained += r.marks_obtained
    entry.total += r.total_marks
    byEnrollment.set(r.enrollment_id, entry)
  }

  const computed = Array.from(byEnrollment.entries()).map(([enrollmentId, { obtained, total }]) => ({
    enrollmentId,
    total: obtained,
    percentage: total > 0 ? Math.round((obtained / total) * 10000) / 100 : 0,
  }))

  // Rank by percentage, descending — ties share the same position (standard
  // competition ranking: 1, 2, 2, 4)
  const ranked = [...computed].sort((a, b) => b.percentage - a.percentage)
  const positions = new Map<string, number>()
  ranked.forEach((row, i) => {
    if (i > 0 && ranked[i - 1].percentage === row.percentage) {
      positions.set(row.enrollmentId, positions.get(ranked[i - 1].enrollmentId)!)
    } else {
      positions.set(row.enrollmentId, i + 1)
    }
  })

  const rows = computed.map((row) => ({
    enrollment_id: row.enrollmentId,
    exam_id: examId,
    total: row.total,
    percentage: row.percentage,
    grade: computeGrade(row.percentage, gradingSystem),
    position: positions.get(row.enrollmentId) ?? null,
  }))

  const { error } = await supabase
    .from("report_cards")
    .upsert(rows, { onConflict: "enrollment_id,exam_id" })

  if (error) return { error: error.message, success: false }

  revalidatePath(`/admin/exams/${examId}`)
  return { error: null, success: true }
}

export async function publishReportCardsAction(examId: string): Promise<FormActionResult> {
  await requireRole("admin")
  const supabase = await createClient()

  const { error } = await supabase
    .from("report_cards")
    .update({ published_at: new Date().toISOString() })
    .eq("exam_id", examId)

  if (error) return { error: error.message, success: false }

  // TODO(WhatsApp): notify parents that results are published, per the spec.

  revalidatePath(`/admin/exams/${examId}`)
  revalidatePath("/student/results")
  return { error: null, success: true }
}

export interface ReportCardRow {
  enrollment_id: string
  student_name: string
  total: number
  percentage: number
  grade: string
  position: number | null
}

export async function listReportCards(examId: string): Promise<ReportCardRow[]> {
  await requireRole("admin")
  const supabase = await createClient()

  const { data } = await supabase
    .from("report_cards")
    .select("enrollment_id, total, percentage, grade, position, student_enrollments(students(full_name))")
    .eq("exam_id", examId)
    .order("position") as unknown as {
      data: Array<{
        enrollment_id: string
        total: number
        percentage: number
        grade: string
        position: number | null
        student_enrollments: { students: { full_name: string } | null } | null
      }> | null
    }

  return (data ?? []).map((row) => ({
    enrollment_id: row.enrollment_id,
    student_name: row.student_enrollments?.students?.full_name ?? "Unknown",
    total: row.total,
    percentage: row.percentage,
    grade: row.grade,
    position: row.position,
  }))
}

// ============================================================================
// Teacher: mark entry, scoped to their own assigned class/section (also
// enforced by RLS — this is the friendly-error layer on top)
// ============================================================================
export interface TeacherExam {
  id: string
  name: string
  class_name: string | null
  start_date: string
  end_date: string
}

export async function getExamsForTeacher(): Promise<TeacherExam[]> {
  const user = await requireRole("teacher")
  const supabase = await createClient()

  const { data: assignments } = await supabase
    .from("teacher_class_assignments")
    .select("class_id")
    .eq("teacher_id", user.profileId ?? "")

  const classIds = [...new Set((assignments ?? []).map((a) => a.class_id))]
  if (classIds.length === 0) return []

  const { data } = await supabase
    .from("exams")
    .select("id, name, start_date, end_date, classes(name)")
    .in("class_id", classIds)
    .order("start_date", { ascending: false }) as unknown as {
      data: Array<{
        id: string
        name: string
        start_date: string
        end_date: string
        classes: { name: string } | null
      }> | null
    }

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    class_name: row.classes?.name ?? null,
    start_date: row.start_date,
    end_date: row.end_date,
  }))
}

export interface MarksEntryStudent {
  enrollment_id: string
  full_name: string
  admission_number: string
  marks_obtained: number | null
  total_marks: number | null
}

export interface MarksEntryData {
  subjects: Array<{ id: string; name: string }>
  students: MarksEntryStudent[]
}

export async function getMarksEntryData(examId: string, subjectId: string): Promise<MarksEntryData> {
  const user = await requireRole("teacher")
  const supabase = await createClient()

  const exam = await getExam(examId)
  if (!exam) return { subjects: [], students: [] }

  const [{ data: subjects }, { data: assignment }] = await Promise.all([
    supabase.from("subjects").select("id, name").eq("class_id", exam.class_id).order("name"),
    supabase
      .from("teacher_class_assignments")
      .select("section_id")
      .eq("teacher_id", user.profileId ?? "")
      .eq("class_id", exam.class_id)
      .eq("session_id", exam.session_id)
      .maybeSingle(),
  ])

  if (!assignment) return { subjects: subjects ?? [], students: [] }

  const { data: enrollments } = await supabase
    .from("student_enrollments")
    .select("id, students(full_name, admission_number)")
    .eq("class_id", exam.class_id)
    .eq("section_id", assignment.section_id)
    .eq("session_id", exam.session_id) as unknown as {
      data: Array<{ id: string; students: { full_name: string; admission_number: string } | null }> | null
    }

  const { data: existingResults } = await supabase
    .from("exam_results")
    .select("enrollment_id, marks_obtained, total_marks")
    .eq("exam_id", examId)
    .eq("subject_id", subjectId)

  const resultsByEnrollment = new Map((existingResults ?? []).map((r) => [r.enrollment_id, r]))

  const students: MarksEntryStudent[] = (enrollments ?? []).map((e) => ({
    enrollment_id: e.id,
    full_name: e.students?.full_name ?? "Unknown",
    admission_number: e.students?.admission_number ?? "",
    marks_obtained: resultsByEnrollment.get(e.id)?.marks_obtained ?? null,
    total_marks: resultsByEnrollment.get(e.id)?.total_marks ?? null,
  }))

  return { subjects: subjects ?? [], students }
}

const marksRowSchema = z.object({
  enrollmentId: z.string().uuid(),
  marksObtained: z.coerce.number().min(0),
})

const saveMarksSchema = z.object({
  examId: z.string().uuid(),
  subjectId: z.string().uuid(),
  totalMarks: z.coerce.number().positive(),
  rows: z.array(marksRowSchema),
})

export type SaveMarksInput = z.infer<typeof saveMarksSchema>

export async function saveMarksAction(input: SaveMarksInput): Promise<FormActionResult> {
  const user = await requireRole("teacher")
  const parsed = saveMarksSchema.safeParse(input)
  if (!parsed.success) {
    return { error: "Invalid marks data.", success: false }
  }

  const v = parsed.data
  if (v.rows.some((r) => r.marksObtained > v.totalMarks)) {
    return { error: "Marks obtained can't exceed total marks.", success: false }
  }

  const supabase = await createClient()
  const rows = v.rows.map((r) => ({
    exam_id: v.examId,
    enrollment_id: r.enrollmentId,
    subject_id: v.subjectId,
    marks_obtained: r.marksObtained,
    total_marks: v.totalMarks,
    teacher_id: user.profileId,
  }))

  const { error } = await supabase
    .from("exam_results")
    .upsert(rows, { onConflict: "exam_id,enrollment_id,subject_id" })

  if (error) return { error: error.message, success: false }

  revalidatePath("/teacher/results")
  return { error: null, success: true }
}

// ============================================================================
// Student: own results + report cards
// ============================================================================
export interface MyExamSummary {
  exam_id: string
  exam_name: string
  start_date: string
  has_report_card: boolean
}

export async function getMyExams(): Promise<MyExamSummary[]> {
  const user = await requireRole("student")
  const supabase = await createClient()

  const { data: results } = await supabase
    .from("exam_results")
    .select("exam_id, student_enrollments!inner(student_id), exams(name, start_date)")
    .eq("student_enrollments.student_id", user.profileId ?? "") as unknown as {
      data: Array<{ exam_id: string; exams: { name: string; start_date: string } | null }> | null
    }

  const { data: reportCards } = await supabase
    .from("report_cards")
    .select("exam_id, student_enrollments!inner(student_id)")
    .eq("student_enrollments.student_id", user.profileId ?? "")
    .not("published_at", "is", null) as unknown as {
      data: Array<{ exam_id: string }> | null
    }

  const publishedExamIds = new Set((reportCards ?? []).map((rc) => rc.exam_id))
  const seen = new Set<string>()
  const summaries: MyExamSummary[] = []

  for (const row of results ?? []) {
    if (seen.has(row.exam_id)) continue
    seen.add(row.exam_id)
    summaries.push({
      exam_id: row.exam_id,
      exam_name: row.exams?.name ?? "Exam",
      start_date: row.exams?.start_date ?? "",
      has_report_card: publishedExamIds.has(row.exam_id),
    })
  }

  return summaries.sort((a, b) => b.start_date.localeCompare(a.start_date))
}

export interface MySubjectResult {
  subject_name: string
  marks_obtained: number
  total_marks: number
}

export async function getMyExamResults(examId: string): Promise<MySubjectResult[]> {
  const user = await requireRole("student")
  const supabase = await createClient()

  const { data } = await supabase
    .from("exam_results")
    .select("marks_obtained, total_marks, subjects(name), student_enrollments!inner(student_id)")
    .eq("exam_id", examId)
    .eq("student_enrollments.student_id", user.profileId ?? "") as unknown as {
      data: Array<{ marks_obtained: number; total_marks: number; subjects: { name: string } | null }> | null
    }

  return (data ?? []).map((row) => ({
    subject_name: row.subjects?.name ?? "Subject",
    marks_obtained: row.marks_obtained,
    total_marks: row.total_marks,
  }))
}

export async function getMyReportCard(examId: string) {
  const user = await requireRole("student")
  const supabase = await createClient()

  const { data } = await supabase
    .from("report_cards")
    .select("*, exams(name), student_enrollments!inner(student_id, classes(name), sections(name))")
    .eq("exam_id", examId)
    .eq("student_enrollments.student_id", user.profileId ?? "")
    .not("published_at", "is", null)
    .maybeSingle()

  return data
}
