import { notFound } from "next/navigation"
import Link from "next/link"
import { Receipt } from "lucide-react"
import { getVoucher } from "@/app/actions/fees"
import { ApplyDiscountForm } from "@/components/admin/apply-discount-form"
import { InstallmentPlanCard } from "@/components/admin/installment-plan"
import { CancelVoucherButton } from "@/components/admin/cancel-voucher-button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

const statusVariant: Record<string, "success" | "secondary" | "destructive" | "warning" | "outline"> = {
  paid: "success",
  unpaid: "outline",
  pending_verification: "secondary",
  overdue: "destructive",
  cancelled: "outline",
}

export default async function VoucherDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const voucher = await getVoucher(id)

  if (!voucher) notFound()

  const student = voucher.student_enrollments?.students
  const plan = voucher.installment_plans?.[0] ?? null

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-xl font-semibold">{voucher.voucher_number}</h1>
          <p className="text-muted-foreground text-sm">
            {student?.full_name} ({student?.admission_number}) ·{" "}
            {voucher.student_enrollments?.classes?.name} - {voucher.student_enrollments?.sections?.name}
          </p>
        </div>
        <Badge className="ml-auto capitalize" variant={statusVariant[voucher.status] ?? "outline"}>
          {voucher.status.replace("_", " ")}
        </Badge>
        {voucher.status === "paid" && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/receipts/${voucher.id}`}>
              <Receipt /> View Receipt
            </Link>
          </Button>
        )}
        {voucher.status !== "paid" && voucher.status !== "cancelled" && (
          <CancelVoucherButton voucherId={voucher.id} />
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <Row label="Tuition fee" value={voucher.tuition_fee} />
            <Row label="Transport fee" value={voucher.transport_fee} />
            <Row label="Other charges" value={voucher.other_charges} />
            <Row label="Previous balance" value={voucher.previous_balance} />
            {voucher.discount_amount > 0 && <Row label="Discount" value={-voucher.discount_amount} />}
            {voucher.late_fee > 0 && <Row label="Late fee" value={voucher.late_fee} />}
            <Separator className="my-2" />
            <Row label="Total due" value={voucher.total_amount} bold />
            <Separator className="my-2" />
            <div className="text-muted-foreground flex justify-between">
              <span>Issue date</span>
              <span>{voucher.issue_date}</span>
            </div>
            <div className="text-muted-foreground flex justify-between">
              <span>Due date</span>
              <span>{voucher.due_date}</span>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <ApplyDiscountForm voucherId={voucher.id} discounts={voucher.discounts} />
          <InstallmentPlanCard voucherId={voucher.id} plan={plan} />
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "text-base font-semibold" : ""}`}>
      <span className={bold ? "" : "text-muted-foreground"}>{label}</span>
      <span>Rs. {value.toLocaleString()}</span>
    </div>
  )
}
