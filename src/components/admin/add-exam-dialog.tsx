"use client"

import * as React from "react"
import { useActionState } from "react"
import { Loader2, Plus } from "lucide-react"
import { toast } from "sonner"

import { createExamAction } from "@/app/actions/academics"
import type { FormActionResult } from "@/lib/action-types"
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

interface ClassOption { id: string; name: string }

const initialState: FormActionResult = { error: null, success: false }

export function AddExamDialog({ classes, sessionId }: { classes: ClassOption[]; sessionId: string }) {
  const [open, setOpen] = React.useState(false)
  const [state, formAction, isPending] = useActionState(createExamAction, initialState)

  React.useEffect(() => {
    if (state.success) { toast.success("Exam created"); setTimeout(() => setOpen(false), 0) }
    else if (state.error) toast.error(state.error)
  }, [state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus /> Add Exam</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Add Exam</DialogTitle>
          <DialogDescription>Creates an exam for one class in the current session.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="sessionId" value={sessionId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Exam name</Label>
            <Input id="name" name="name" placeholder="e.g. Mid-Term Examination" required />
            {state.fieldErrors?.name && <p className="text-destructive text-xs">{state.fieldErrors.name[0]}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Class</Label>
            <Select name="classId" required>
              <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
              <SelectContent>
                {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {state.fieldErrors?.classId && <p className="text-destructive text-xs">{state.fieldErrors.classId[0]}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="startDate">Start date</Label>
              <Input id="startDate" name="startDate" type="date" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="endDate">End date</Label>
              <Input id="endDate" name="endDate" type="date" required />
            </div>
          </div>
          {state.error && !state.fieldErrors && <p className="text-destructive text-sm">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              Add Exam
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
