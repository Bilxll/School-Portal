"use client"

import * as React from "react"
import { useActionState } from "react"
import { Loader2, Pencil, Wallet } from "lucide-react"
import { toast } from "sonner"

import { upsertFeeStructureAction } from "@/app/actions/fees"
import type { FormActionResult } from "@/lib/action-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface ClassOption { id: string; name: string }
interface StructureRow {
  id: string
  class_id: string
  tuition_fee: number
  transport_fee: number
  effective_from: string
  classes: { name: string } | null
}

const initialState: FormActionResult = { error: null, success: false }

export function FeeStructuresManager({
  structures,
  classes,
  sessionId,
}: {
  structures: StructureRow[]
  classes: ClassOption[]
  sessionId: string
}) {
  const structureByClass = new Map(structures.map((s) => [s.class_id, s]))

  if (classes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <Wallet className="text-muted-foreground size-8" />
        <p className="font-medium">No classes yet</p>
        <p className="text-muted-foreground text-sm">Add classes first, then set their fee structure here.</p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Class</TableHead>
            <TableHead>Tuition fee</TableHead>
            <TableHead>Transport fee</TableHead>
            <TableHead>Effective from</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {classes.map((c) => {
            const structure = structureByClass.get(c.id)
            return (
              <TableRow key={c.id}>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell>{structure ? `Rs. ${structure.tuition_fee.toLocaleString()}` : "—"}</TableCell>
                <TableCell>{structure ? `Rs. ${structure.transport_fee.toLocaleString()}` : "—"}</TableCell>
                <TableCell className="text-muted-foreground">{structure?.effective_from ?? "—"}</TableCell>
                <TableCell>
                  <EditStructureDialog
                    classId={c.id}
                    className={c.name}
                    sessionId={sessionId}
                    structure={structure}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

function EditStructureDialog({
  classId,
  className,
  sessionId,
  structure,
}: {
  classId: string
  className: string
  sessionId: string
  structure?: StructureRow
}) {
  const [open, setOpen] = React.useState(false)
  const [state, formAction, isPending] = useActionState(upsertFeeStructureAction, initialState)

  React.useEffect(() => {
    if (state.success) {
      toast.success("Fee structure saved")
      setTimeout(() => setOpen(false), 0)
    } else if (state.error) {
      toast.error(state.error)
    }
  }, [state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" className="size-7">
          <Pencil className="size-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{className} — Fee Structure</DialogTitle>
          <DialogDescription>Applies to every voucher generated for this class from the effective date.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="classId" value={classId} />
          <input type="hidden" name="sessionId" value={sessionId} />
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tuitionFee">Tuition fee</Label>
              <Input id="tuitionFee" name="tuitionFee" type="number" min="0" step="0.01" defaultValue={structure?.tuition_fee ?? 0} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="transportFee">Transport fee</Label>
              <Input id="transportFee" name="transportFee" type="number" min="0" step="0.01" defaultValue={structure?.transport_fee ?? 0} required />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="effectiveFrom">Effective from</Label>
            <Input
              id="effectiveFrom"
              name="effectiveFrom"
              type="date"
              defaultValue={structure?.effective_from ?? new Date().toISOString().slice(0, 10)}
              required
            />
          </div>
          {state.error && <p className="text-destructive text-sm">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
