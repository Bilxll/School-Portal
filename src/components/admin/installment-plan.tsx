"use client"

import * as React from "react"
import { useActionState } from "react"
import { CheckCircle2, Circle, Loader2, Split } from "lucide-react"
import { toast } from "sonner"

import { createInstallmentPlanAction, markInstallmentPaidAction } from "@/app/actions/fees"
import type { FormActionResult } from "@/lib/action-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface Installment { id: string; amount: number; due_date: string; status: string }
interface Plan { id: string; number_of_installments: number; status: string; installments: Installment[] }

const initialState: FormActionResult = { error: null, success: false }

export function InstallmentPlanCard({ voucherId, plan }: { voucherId: string; plan: Plan | null }) {
  const [state, formAction, isPending] = useActionState(createInstallmentPlanAction, initialState)

  React.useEffect(() => {
    if (state.success) toast.success("Installment plan created")
    else if (state.error) toast.error(state.error)
  }, [state])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Split className="size-4" /> Installments</CardTitle>
      </CardHeader>
      <CardContent>
        {plan ? (
          <div className="flex flex-col gap-2">
            {plan.installments
              .sort((a, b) => a.due_date.localeCompare(b.due_date))
              .map((inst, i) => (
                <InstallmentRow key={inst.id} installment={inst} index={i} voucherId={voucherId} />
              ))}
          </div>
        ) : (
          <form action={formAction} className="flex items-end gap-2">
            <input type="hidden" name="voucherId" value={voucherId} />
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="numberOfInstallments">Split into</Label>
              <Input
                id="numberOfInstallments"
                name="numberOfInstallments"
                type="number"
                min="2"
                max="12"
                defaultValue={3}
                className="w-24"
              />
            </div>
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              Create Plan
            </Button>
          </form>
        )}
        {state.error && <p className="text-destructive mt-2 text-sm">{state.error}</p>}
      </CardContent>
    </Card>
  )
}

function InstallmentRow({ installment, index, voucherId }: { installment: Installment; index: number; voucherId: string }) {
  const [isPending, startTransition] = React.useTransition()

  function handleMarkPaid() {
    startTransition(async () => {
      const result = await markInstallmentPaidAction(installment.id, voucherId)
      if (result.success) toast.success("Installment marked paid")
      else toast.error(result.error ?? "Could not update installment.")
    })
  }

  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
      <div className="flex items-center gap-2">
        {installment.status === "paid" ? (
          <CheckCircle2 className="text-success size-4" />
        ) : (
          <Circle className="text-muted-foreground size-4" />
        )}
        <span>Installment {index + 1}</span>
        <span className="text-muted-foreground">— due {installment.due_date}</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-medium">Rs. {installment.amount.toLocaleString()}</span>
        {installment.status !== "paid" && (
          <Button size="sm" variant="outline" onClick={handleMarkPaid} disabled={isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : "Mark paid"}
          </Button>
        )}
      </div>
    </div>
  )
}
