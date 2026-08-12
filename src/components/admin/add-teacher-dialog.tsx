"use client"

import * as React from "react"
import { useActionState } from "react"
import { Loader2, Plus } from "lucide-react"
import { toast } from "sonner"

import { createTeacherAction } from "@/app/actions/teachers"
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

export function AddTeacherDialog() {
  const [open, setOpen] = React.useState(false)
  const [state, formAction, isPending] = useActionState(createTeacherAction, initialState)

  React.useEffect(() => {
    if (state.success) {
      toast.success("Teacher added")
      setTimeout(() => setOpen(false), 0)
    } else if (state.error) {
      toast.error(state.error)
    }
  }, [state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus /> Add Teacher</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Teacher</DialogTitle>
          <DialogDescription>Add a teacher record. You can create their login afterwards.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" name="fullName" required />
            {state.fieldErrors?.fullName && <p className="text-destructive text-xs">{state.fieldErrors.fullName[0]}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="whatsapp">WhatsApp</Label>
              <Input id="whatsapp" name="whatsapp" placeholder="+92…" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qualification">Qualification</Label>
            <Input id="qualification" name="qualification" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="joiningDate">Joining date</Label>
            <Input id="joiningDate" name="joiningDate" type="date" />
          </div>
          {state.error && !state.fieldErrors && <p className="text-destructive text-sm">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              Add Teacher
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
