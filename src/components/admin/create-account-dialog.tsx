"use client"

import * as React from "react"
import { KeyRound, Loader2 } from "lucide-react"
import { toast } from "sonner"

import { createStudentAccountAction, createTeacherAccountAction } from "@/app/actions/users"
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

interface Props {
  profileId: string
  role: "student" | "teacher"
  hasAccount: boolean
}

// Provisions a Supabase Auth login for an existing teacher/student record.
// Uses the service-role actions from Module 3 (createTeacherAccountAction /
// createStudentAccountAction) — the admin sets a temporary password here,
// and can walk the person through the "forgot password" flow afterwards if
// they'd rather set their own.
export function CreateAccountDialog({ profileId, role, hasAccount }: Props) {
  const [open, setOpen] = React.useState(false)
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [isPending, startTransition] = React.useTransition()

  if (hasAccount) {
    return (
      <Button variant="outline" disabled>
        <KeyRound /> Login already created
      </Button>
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const action = role === "student" ? createStudentAccountAction : createTeacherAccountAction
      const result = await action({
        [role === "student" ? "studentId" : "teacherId"]: profileId,
        email,
        password,
      } as never)

      if (result.success) {
        toast.success("Login created")
        setOpen(false)
      } else {
        toast.error(result.error ?? "Could not create the login.")
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <KeyRound /> Create login
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Create login</DialogTitle>
          <DialogDescription>
            Sets up portal access. Share these credentials securely — they can change their
            password afterwards.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password">Temporary password</Label>
            <Input
              id="password"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              Create login
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
