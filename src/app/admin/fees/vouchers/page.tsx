import { Suspense } from "react"
import { listVouchers } from "@/app/actions/fees"
import { VouchersTable } from "@/components/admin/vouchers-table"
import { DataTableToolbar } from "@/components/admin/data-table-toolbar"
import { PaginationFooter } from "@/components/admin/pagination-footer"
import { Skeleton } from "@/components/ui/skeleton"

const PAGE_SIZE = 10

export default async function VouchersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>
}) {
  const params = await searchParams
  const page = Number(params.page ?? "1")

  const { vouchers, total } = await listVouchers({
    search: params.search,
    status: params.status,
    page,
    pageSize: PAGE_SIZE,
  })

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Fee Vouchers</h1>
        <p className="text-muted-foreground text-sm">All generated vouchers across every class.</p>
      </div>

      <Suspense fallback={<Skeleton className="h-10 w-full max-w-sm" />}>
        <DataTableToolbar
          searchPlaceholder="Search by voucher number…"
          statusOptions={[
            { value: "unpaid", label: "Unpaid" },
            { value: "pending_verification", label: "Pending verification" },
            { value: "paid", label: "Paid" },
            { value: "overdue", label: "Overdue" },
            { value: "cancelled", label: "Cancelled" },
          ]}
        />
      </Suspense>

      <VouchersTable vouchers={vouchers} />
      <Suspense fallback={null}>
        <PaginationFooter total={total} pageSize={PAGE_SIZE} />
      </Suspense>
    </div>
  )
}
