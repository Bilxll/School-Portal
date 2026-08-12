import { Suspense } from "react"
import { listStudents } from "@/app/actions/students"
import { listClassesWithSections, listSessions } from "@/app/actions/classes"
import { StudentsTable } from "@/components/admin/students-table"
import { DataTableToolbar } from "@/components/admin/data-table-toolbar"
import { PaginationFooter } from "@/components/admin/pagination-footer"
import { AddStudentDialog } from "@/components/admin/add-student-dialog"
import { Skeleton } from "@/components/ui/skeleton"

const PAGE_SIZE = 10

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>
}) {
  const params = await searchParams
  const page = Number(params.page ?? "1")

  const [{ students, total }, classes, sessions] = await Promise.all([
    listStudents({ search: params.search, status: params.status, page, pageSize: PAGE_SIZE }),
    listClassesWithSections(),
    listSessions(),
  ])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold">Students</h1>
          <p className="text-muted-foreground text-sm">Manage student records and enrollment.</p>
        </div>
        <AddStudentDialog classes={classes} sessions={sessions} />
      </div>

      <Suspense fallback={<Skeleton className="h-10 w-full max-w-sm" />}>
        <DataTableToolbar
          searchPlaceholder="Search by name or admission number…"
          statusOptions={[
            { value: "active", label: "Active" },
            { value: "graduated", label: "Graduated" },
            { value: "left", label: "Left" },
          ]}
        />
      </Suspense>

      <StudentsTable students={students} />
      <Suspense fallback={null}>
        <PaginationFooter total={total} pageSize={PAGE_SIZE} />
      </Suspense>
    </div>
  )
}
