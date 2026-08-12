"use client"

import * as React from "react"
import { useActionState } from "react"
import { Loader2, Upload } from "lucide-react"
import { toast } from "sonner"

import { createClient } from "@/lib/supabase/client"
import { submitPaymentScreenshotAction } from "@/app/actions/payments"
import type { FormActionResult } from "@/lib/action-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

const initialState: FormActionResult = { error: null, success: false }

export function UploadPaymentDialog({
  voucherId,
  voucherNumber,
  studentId,
}: {
  voucherId: string
  voucherNumber: string
  studentId: string
}) {
  const [open, setOpen] = React.useState(false)
  const [file, setFile] = React.useState<File | null>(null)
  const [screenshotUrl, setScreenshotUrl] = React.useState("")
  const [isUploading, setIsUploading] = React.useState(false)
  const [state, formAction, isPending] = useActionState(submitPaymentScreenshotAction, initialState)

  React.useEffect(() => {
    if (state.success) {
      toast.success("Payment submitted for review")
      setTimeout(() => setOpen(false), 0)
    } else if (state.error) {
      toast.error(state.error)
    }
  }, [state])

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (!selected) return
    setFile(selected)
    setIsUploading(true)

    try {
      const supabase = createClient()
      const ext = selected.name.split(".").pop()
      const path = `${studentId}/${voucherId}/${Date.now()}.${ext}`

      const { error } = await supabase.storage
        .from("payment-screenshots")
        .upload(path, selected, { upsert: false })

      if (error) {
        toast.error("Upload failed: " + error.message)
        setFile(null)
        return
      }

      setScreenshotUrl(path)
      toast.success("Screenshot uploaded")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Upload /> Upload Payment
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Upload Payment Proof</DialogTitle>
          <DialogDescription>For voucher {voucherNumber}. The admin will review and approve it.</DialogDescription>
        </DialogHeader>

        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="voucherId" value={voucherId} />
          <input type="hidden" name="screenshotUrl" value={screenshotUrl} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="screenshot">Payment screenshot</Label>
            <Input id="screenshot" type="file" accept="image/*,application/pdf" onChange={handleFileChange} />
            {isUploading && <p className="text-muted-foreground flex items-center gap-1 text-xs"><Loader2 className="size-3 animate-spin" /> Uploading…</p>}
            {screenshotUrl && !isUploading && <p className="text-success text-xs">✓ {file?.name} uploaded</p>}
            {state.fieldErrors?.screenshotUrl && <p className="text-destructive text-xs">{state.fieldErrors.screenshotUrl[0]}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="transactionId">Transaction ID</Label>
              <Input id="transactionId" name="transactionId" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bankName">Bank</Label>
              <Input id="bankName" name="bankName" />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="paymentDate">Payment date</Label>
            <Input id="paymentDate" name="paymentDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Input id="notes" name="notes" placeholder="Anything the admin should know" />
          </div>

          {state.error && !state.fieldErrors && <p className="text-destructive text-sm">{state.error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={isPending || isUploading || !screenshotUrl}>
              {isPending && <Loader2 className="animate-spin" />}
              Submit for review
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
