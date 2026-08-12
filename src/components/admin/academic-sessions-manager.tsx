"use client"

import * as React from "react"
import { useActionState } from "react"
import { CheckCircle2, Loader2, Plus } from "lucide-react"
import { toast } from "sonner"

import { createSessionAction, setCurrentSessionAction } from "@/app/actions/settings"
import type { FormActionResult } from "@/lib/action-types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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

interface Session { id: string; name: string; start_date: string; end_date: string; is_current: boolean }

const initialState: FormActionResult = { error: null, success: false }

export function AcademicSessionsManager({ sessions }: { sessions: Session[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Academic Sessions</CardTitle>
        <AddSessionDialog />
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {sessions.map((s) => (
          <SessionRow key={s.id} session={s} />
        ))}
      </CardContent>
    </Card>
  )
}

function SessionRow({ session }: { session: Session }) {
  const [isPending, startTransition] = React.useTransition()

  function handleSetCurrent() {
    startTransition(async () => {
      const result = await setCurrentSessionAction(session.id)
      if (result.success) toast.success(`${session.name} is now the current session`)
      else toast.error(result.error ?? "Could not switch session.")
    })
  }

  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
      <div>
        <span className="font-medium">{session.name}</span>
        <span className="text-muted-foreground ml-2">{session.start_date} – {session.end_date}</span>
      </div>
      {session.is_current ? (
        <Badge variant="success"><CheckCircle2 className="size-3" /> Current</Badge>
      ) : (
        <Button size="sm" variant="outline" onClick={handleSetCurrent} disabled={isPending}>
          {isPending && <Loader2 className="animate-spin" />}
          Make current
        </Button>
      )}
    </div>
  )
}

function AddSessionDialog() {
  const [open, setOpen] = React.useState(false)
  const [state, formAction, isPending] = useActionState(createSessionAction, initialState)

  React.useEffect(() => {
    if (state.success) { toast.success("Session created"); setTimeout(() => setOpen(false), 0) }
    else if (state.error) toast.error(state.error)
  }, [state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm"><Plus /> New Session</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>New Academic Session</DialogTitle>
          <DialogDescription>Doesn&apos;t automatically become current — switch to it when you&apos;re ready.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" placeholder="e.g. 2027-2028" required />
            {state.fieldErrors?.name && <p className="text-destructive text-xs">{state.fieldErrors.name[0]}</p>}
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
              Create Session
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
