"use client"

import * as React from "react"
import { useActionState } from "react"
import { Loader2, Plus } from "lucide-react"

import { createStudentAction, type FormActionResult } from "@/app/actions/students"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"

interface SectionOption { id: string; name: string }
interface ClassOption { id: string; name: string; sections: SectionOption[] }
interface SessionOption { id: string; name: string; is_current: boolean }

const initialState: FormActionResult = { error: null, success: false }

export function AddStudentDialog({
  classes,
  sessions,
}: {
  classes: ClassOption[]
  sessions: SessionOption[]
}) {
  const [open, setOpen] = React.useState(false)
  const [state, formAction, isPending] = useActionState(createStudentAction, initialState)
  const [selectedClassId, setSelectedClassId] = React.useState<string>("")
  const [parentMode, setParentMode] = React.useState<"new" | "existing">("new")

  const currentSession = sessions.find((s) => s.is_current) ?? sessions[0]
  const selectedClass = classes.find((c) => c.id === selectedClassId)

  React.useEffect(() => {
    if (state.success) {
      toast.success("Student added")
      setTimeout(() => setOpen(false), 0)
    } else if (state.error) {
      toast.error(state.error)
    }
  }, [state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> Add Student
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Student</DialogTitle>
          <DialogDescription>Enroll a new student for the current session.</DialogDescription>
        </DialogHeader>

        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="sessionId" value={currentSession?.id ?? ""} />

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 flex flex-col gap-1.5">
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" name="fullName" required />
              {state.fieldErrors?.fullName && (
                <p className="text-destructive text-xs">{state.fieldErrors.fullName[0]}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="admissionNumber">Admission #</Label>
              <Input id="admissionNumber" name="admissionNumber" required />
              {state.fieldErrors?.admissionNumber && (
                <p className="text-destructive text-xs">{state.fieldErrors.admissionNumber[0]}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="dob">Date of birth</Label>
              <Input id="dob" name="dob" type="date" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Gender</Label>
              <Select name="gender">
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Roll number</Label>
              <Input name="rollNumber" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t pt-4">
            <div className="flex flex-col gap-1.5">
              <Label>Class</Label>
              <Select name="classId" onValueChange={setSelectedClassId} required>
                <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {state.fieldErrors?.classId && (
                <p className="text-destructive text-xs">{state.fieldErrors.classId[0]}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Section</Label>
              <Select name="sectionId" disabled={!selectedClass} required>
                <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                <SelectContent>
                  {selectedClass?.sections.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {state.fieldErrors?.sectionId && (
                <p className="text-destructive text-xs">{state.fieldErrors.sectionId[0]}</p>
              )}
            </div>
          </div>

          <div className="border-t pt-4">
            <Tabs value={parentMode} onValueChange={(v) => setParentMode(v as "new" | "existing")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="new">New parent</TabsTrigger>
                <TabsTrigger value="existing">Sibling (existing parent)</TabsTrigger>
              </TabsList>
              <TabsContent value="new" className="mt-3 grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Father&apos;s name</Label>
                  <Input name="fatherName" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Father&apos;s WhatsApp</Label>
                  <Input name="fatherWhatsapp" placeholder="+92…" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Mother&apos;s name</Label>
                  <Input name="motherName" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Mother&apos;s WhatsApp</Label>
                  <Input name="motherWhatsapp" placeholder="+92…" />
                </div>
                <div className="col-span-2 flex flex-col gap-1.5">
                  <Label>Address</Label>
                  <Input name="address" />
                </div>
              </TabsContent>
              <TabsContent value="existing" className="mt-3 flex flex-col gap-1.5">
                <Label htmlFor="existingParentId">Parent ID</Label>
                <Input
                  id="existingParentId"
                  name="existingParentId"
                  placeholder="Paste the parent's ID from the sibling's record"
                />
                <p className="text-muted-foreground text-xs">
                  Open the sibling&apos;s student page to copy their Parent ID.
                </p>
              </TabsContent>
            </Tabs>
          </div>

          {state.error && !state.fieldErrors && (
            <p className="text-destructive text-sm">{state.error}</p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              Add Student
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
