"use client"

import * as React from "react"
import { Ban, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

import { cancelVoucherAction } from "@/app/actions/fees"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export function CancelVoucherButton({ voucherId }: { voucherId: string }) {
  const router = useRouter()
  const [isPending, startTransition] = React.useTransition()

  function handleCancel() {
    startTransition(async () => {
      const result = await cancelVoucherAction(voucherId)
      if (result.success) {
        toast.success("Voucher cancelled")
        router.refresh()
      } else {
        toast.error(result.error ?? "Could not cancel voucher.")
      }
    })
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Ban /> Cancel voucher
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel this voucher?</AlertDialogTitle>
          <AlertDialogDescription>
            This marks the voucher as cancelled. It won&apos;t be deleted, and the student&apos;s
            ledger history stays intact.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep voucher</AlertDialogCancel>
          <AlertDialogAction onClick={handleCancel} disabled={isPending}>
            {isPending && <Loader2 className="animate-spin" />}
            Cancel voucher
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
