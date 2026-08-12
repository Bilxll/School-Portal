import { notFound } from "next/navigation"
import { getReceiptForVoucher } from "@/app/actions/payments"
import { PrintReceiptButton } from "@/components/print-receipt-button"

export default async function ReceiptPage({ params }: { params: Promise<{ voucherId: string }> }) {
  const { voucherId } = await params
  const receipt = await getReceiptForVoucher(voucherId)

  if (!receipt) notFound()

  const voucher = receipt.fee_vouchers
  const student = voucher?.student_enrollments?.students

  return (
    <div className="mx-auto flex min-h-svh max-w-lg flex-col gap-6 p-8 print:p-0">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="text-lg font-semibold">Receipt</h1>
        <PrintReceiptButton />
      </div>

      <div className="rounded-lg border p-8 print:border-none">
        <div className="mb-6 flex items-center justify-between border-b pb-4">
          <div>
            <p className="text-lg font-bold">School Management Portal</p>
            <p className="text-muted-foreground text-sm">Official Payment Receipt</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm font-medium">{receipt.receipt_number}</p>
            <p className="text-muted-foreground text-sm">{receipt.issue_date}</p>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Student</p>
            <p className="font-medium">{student?.full_name}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Admission #</p>
            <p className="font-medium">{student?.admission_number}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Class</p>
            <p className="font-medium">
              {voucher?.student_enrollments?.classes?.name} - {voucher?.student_enrollments?.sections?.name}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Voucher #</p>
            <p className="font-medium">{voucher?.voucher_number}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Billing month</p>
            <p className="font-medium">
              {voucher?.month &&
                new Date(voucher.month).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t pt-4">
          <span className="font-medium">Amount paid</span>
          <span className="text-xl font-bold">Rs. {receipt.amount.toLocaleString()}</span>
        </div>
      </div>

      <p className="text-muted-foreground text-center text-xs print:hidden">
        This is a system-generated receipt.
      </p>
    </div>
  )
}
