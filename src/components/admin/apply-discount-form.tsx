"use client"

import { useActionState, useEffect } from "react"
import { Loader2, Tag } from "lucide-react"
import { toast } from "sonner"

import { applyDiscountAction } from "@/app/actions/fees"
import type { FormActionResult } from "@/lib/action-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface Discount { id: string; type: string; value: number; reason: string | null; created_at: string }

const initialState: FormActionResult = { error: null, success: false }

export function ApplyDiscountForm({ voucherId, discounts }: { voucherId: string; discounts: Discount[] }) {
  const [state, formAction, isPending] = useActionState(applyDiscountAction, initialState)

  useEffect(() => {
    if (state.success) toast.success("Discount applied")
    else if (state.error) toast.error(state.error)
  }, [state])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Tag className="size-4" /> Discounts</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {discounts.length > 0 && (
          <div className="flex flex-col gap-1.5 text-sm">
            {discounts.map((d) => (
              <div key={d.id} className="text-muted-foreground flex justify-between">
                <span>{d.reason || "Discount"} ({d.type === "percentage" ? `${d.value}%` : `Rs. ${d.value}`})</span>
                <span>{new Date(d.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="voucherId" value={voucherId} />
          <div className="grid grid-cols-2 gap-2">
            <Select name="type" defaultValue="fixed">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="fixed">Fixed amount</SelectItem>
                <SelectItem value="percentage">Percentage</SelectItem>
              </SelectContent>
            </Select>
            <Input name="value" type="number" min="0" step="0.01" placeholder="Amount" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Input id="reason" name="reason" placeholder="e.g. Sibling discount" />
          </div>
          {state.error && <p className="text-destructive text-sm">{state.error}</p>}
          <Button type="submit" size="sm" disabled={isPending} className="self-start">
            {isPending && <Loader2 className="animate-spin" />}
            Apply Discount
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
