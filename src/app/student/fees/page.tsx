import { listMyVouchers } from "@/app/actions/payments"
import { requireRole } from "@/lib/auth/get-current-user"
import { MyVouchersList } from "@/components/student/my-vouchers-list"

export default async function StudentFeesPage() {
  const user = await requireRole("student")
  const vouchers = await listMyVouchers()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Fees</h1>
        <p className="text-muted-foreground text-sm">Your vouchers and payment history.</p>
      </div>
      <MyVouchersList vouchers={vouchers} studentId={user.profileId ?? ""} />
    </div>
  )
}
