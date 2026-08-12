"use client"

import * as React from "react"
import { useActionState } from "react"
import { Loader2, Plus, School } from "lucide-react"
import { toast } from "sonner"

import { createClassAction, createSectionAction } from "@/app/actions/classes"
import type { FormActionResult } from "@/lib/action-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
interface SessionOption { id: string; name: string; is_current: boolean }

const initialState: FormActionResult = { error: null, success: false }

export function ClassesManager({ classes, sessions }: { classes: ClassOption[]; sessions: SessionOption[] }) {
  const currentSession = sessions.find((s) => s.is_current) ?? sessions[0]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground text-sm">
          Showing classes for <span className="font-medium">{currentSession?.name ?? "—"}</span>
        </p>
        <AddClassDialog sessionId={currentSession?.id ?? ""} />
      </div>

      {classes.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
          <School className="text-muted-foreground size-8" />
          <p className="font-medium">No classes yet</p>
          <p className="text-muted-foreground text-sm">Add your first class to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <Card key={c.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  {c.name}
                  <AddSectionDialog classId={c.id} />
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {c.sections.length === 0 ? (
                  <span className="text-muted-foreground text-sm">No sections yet</span>
                ) : (
                  c.sections.map((s) => (
                    <Badge key={s.id} variant="secondary">{s.name}</Badge>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

function AddClassDialog({ sessionId }: { sessionId: string }) {
  const [open, setOpen] = React.useState(false)
  const [state, formAction, isPending] = useActionState(createClassAction, initialState)

  React.useEffect(() => {
    if (state.success) { toast.success("Class added"); setTimeout(() => setOpen(false), 0) }
    else if (state.error) toast.error(state.error)
  }, [state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus /> Add Class</Button></DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Add Class</DialogTitle>
          <DialogDescription>Creates a class for the current academic session.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="sessionId" value={sessionId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Class name</Label>
            <Input id="name" name="name" placeholder="e.g. Grade 6" required />
          </div>
          {state.error && <p className="text-destructive text-sm">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              Add Class
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function AddSectionDialog({ classId }: { classId: string }) {
  const [open, setOpen] = React.useState(false)
  const [state, formAction, isPending] = useActionState(createSectionAction, initialState)

  React.useEffect(() => {
    if (state.success) { toast.success("Section added"); setTimeout(() => setOpen(false), 0) }
    else if (state.error) toast.error(state.error)
  }, [state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" className="size-7"><Plus className="size-3.5" /></Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Add Section</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="classId" value={classId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sectionName">Section name</Label>
            <Input id="sectionName" name="name" placeholder="e.g. A" required />
          </div>
          {state.error && <p className="text-destructive text-sm">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              Add Section
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
