"use client"

import * as React from "react"
import { useActionState } from "react"
import { CheckCircle2, ClipboardCheck, Loader2, XCircle } from "lucide-react"
import { toast } from "sonner"

import { approvePaymentAction, rejectPaymentAction, getSignedScreenshotUrl } from "@/app/actions/payments"
import type { PendingPayment } from "@/app/actions/payments"
import type { FormActionResult } from "@/lib/action-types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function PaymentsQueue({ payments }: { payments: PendingPayment[] }) {
  if (payments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <ClipboardCheck className="text-muted-foreground size-8" />
        <p className="font-medium">Nothing to review</p>
        <p className="text-muted-foreground text-sm">Payment submissions will show up here.</p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {payments.map((p) => (
        <PaymentCard key={p.id} payment={p} />
      ))}
    </div>
  )
}

function PaymentCard({ payment }: { payment: PendingPayment }) {
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)
  const [isApproving, startApprove] = React.useTransition()

  React.useEffect(() => {
    getSignedScreenshotUrl(payment.screenshot_url).then(setPreviewUrl)
  }, [payment.screenshot_url])

  function handleApprove() {
    startApprove(async () => {
      const result = await approvePaymentAction(payment.id)
      if (result.success) toast.success("Payment approved — receipt generated")
      else toast.error(result.error ?? "Could not approve payment.")
    })
  }

  return (
    <Card className="overflow-hidden">
      {previewUrl && (
        <div className="bg-muted relative aspect-video overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- signed URL domain varies per Supabase project, can't be allowlisted for next/image ahead of time */}
          <img src={previewUrl} alt="Payment screenshot" className="size-full object-contain" />
        </div>
      )}
      <CardContent className="flex flex-col gap-2 pt-4">
        <p className="font-medium">{payment.voucher_number}</p>
        <p className="text-muted-foreground text-sm">{payment.student_name}</p>
        <p className="text-sm">Rs. {payment.total_amount.toLocaleString()}</p>
        {payment.transaction_id && (
          <p className="text-muted-foreground text-xs">Txn: {payment.transaction_id}</p>
        )}
        {payment.bank_name && <p className="text-muted-foreground text-xs">{payment.bank_name}</p>}
        <p className="text-muted-foreground text-xs">Paid on {payment.payment_date}</p>

        <div className="mt-2 flex gap-2">
          <Button size="sm" className="flex-1" onClick={handleApprove} disabled={isApproving}>
            {isApproving ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
            Approve
          </Button>
          <RejectDialog paymentId={payment.id} />
        </div>
      </CardContent>
    </Card>
  )
}

const initialState: FormActionResult = { error: null, success: false }

function RejectDialog({ paymentId }: { paymentId: string }) {
  const [open, setOpen] = React.useState(false)
  const [state, formAction, isPending] = useActionState(rejectPaymentAction, initialState)

  React.useEffect(() => {
    if (state.success) {
      toast.success("Payment rejected")
      setTimeout(() => setOpen(false), 0)
    } else if (state.error) {
      toast.error(state.error)
    }
  }, [state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="flex-1">
          <XCircle /> Reject
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Reject payment</DialogTitle>
          <DialogDescription>The voucher goes back to unpaid so the parent can resubmit.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="paymentId" value={paymentId} />
          <Textarea name="reason" placeholder="Reason for rejection…" required />
          {state.error && <p className="text-destructive text-sm">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              Reject
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
