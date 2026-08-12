"use client"

import * as React from "react"
import { useActionState } from "react"
import { CheckCircle2, Loader2, ReceiptText } from "lucide-react"

import { generateVouchersAction, type GenerateVouchersResult } from "@/app/actions/fees"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface SectionOption { id: string; name: string }
interface ClassOption { id: string; name: string; sections: SectionOption[] }

const initialState: GenerateVouchersResult = { error: null, success: false }

function firstOfNextMonth() {
  const d = new Date()
  d.setMonth(d.getMonth() + 1, 1)
  return d.toISOString().slice(0, 10)
}

function tenthOfNextMonth() {
  const d = new Date()
  d.setMonth(d.getMonth() + 1, 10)
  return d.toISOString().slice(0, 10)
}

export function GenerateVouchersDialog({
  classes,
  sessionId,
}: {
  classes: ClassOption[]
  sessionId: string
}) {
  const [open, setOpen] = React.useState(false)
  const [state, formAction, isPending] = useActionState(generateVouchersAction, initialState)
  const [classId, setClassId] = React.useState("")
  const selectedClass = classes.find((c) => c.id === classId)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <ReceiptText /> Generate Vouchers
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Generate Monthly Vouchers</DialogTitle>
          <DialogDescription>
            Creates a fee voucher for every active student in the selected class (and section,
            if chosen) who doesn&apos;t already have one for that month.
          </DialogDescription>
        </DialogHeader>

        {state.success ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <CheckCircle2 className="text-success size-10" />
            <p className="text-sm">
              <span className="font-medium">{state.generated}</span> voucher{state.generated === 1 ? "" : "s"} generated.
              {state.skipped ? ` ${state.skipped} skipped (already existed).` : ""}
            </p>
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Close</Button>
          </div>
        ) : (
          <form action={formAction} className="flex flex-col gap-4">
            <input type="hidden" name="sessionId" value={sessionId} />
            <div className="flex flex-col gap-1.5">
              <Label>Class</Label>
              <Select name="classId" onValueChange={setClassId} required>
                <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                <SelectContent>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {state.fieldErrors?.classId && <p className="text-destructive text-xs">{state.fieldErrors.classId[0]}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Section (optional)</Label>
              <Select name="sectionId" disabled={!selectedClass}>
                <SelectTrigger><SelectValue placeholder="All sections" /></SelectTrigger>
                <SelectContent>
                  {selectedClass?.sections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="month">Billing month</Label>
                <Input id="month" name="month" type="date" defaultValue={firstOfNextMonth()} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="dueDate">Due date</Label>
                <Input id="dueDate" name="dueDate" type="date" defaultValue={tenthOfNextMonth()} required />
              </div>
            </div>
            {state.error && <p className="text-destructive text-sm">{state.error}</p>}
            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="animate-spin" />}
                Generate
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
