import { Suspense } from "react"
import { listTeachers } from "@/app/actions/teachers"
import { TeachersTable } from "@/components/admin/teachers-table"
import { DataTableToolbar } from "@/components/admin/data-table-toolbar"
import { PaginationFooter } from "@/components/admin/pagination-footer"
import { AddTeacherDialog } from "@/components/admin/add-teacher-dialog"
import { Skeleton } from "@/components/ui/skeleton"

const PAGE_SIZE = 10

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>
}) {
  const params = await searchParams
  const page = Number(params.page ?? "1")

  const { teachers, total } = await listTeachers({
    search: params.search,
    status: params.status,
    page,
    pageSize: PAGE_SIZE,
  })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold">Teachers</h1>
          <p className="text-muted-foreground text-sm">Manage teacher records and class assignments.</p>
        </div>
        <AddTeacherDialog />
      </div>

      <Suspense fallback={<Skeleton className="h-10 w-full max-w-sm" />}>
        <DataTableToolbar
          searchPlaceholder="Search by name…"
          statusOptions={[
            { value: "active", label: "Active" },
            { value: "inactive", label: "Inactive" },
          ]}
        />
      </Suspense>

      <TeachersTable teachers={teachers} />
      <Suspense fallback={null}>
        <PaginationFooter total={total} pageSize={PAGE_SIZE} />
      </Suspense>
    </div>
  )
}
