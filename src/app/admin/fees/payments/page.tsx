import { listPendingPayments } from "@/app/actions/payments"
import { PaymentsQueue } from "@/components/admin/payments-queue"

export default async function PaymentsQueuePage() {
  const payments = await listPendingPayments()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Payment Verification</h1>
        <p className="text-muted-foreground text-sm">Review and approve payment screenshots submitted by parents.</p>
      </div>
      <PaymentsQueue payments={payments} />
    </div>
  )
}
