"use client"

import * as React from "react"
import { Loader2, Plus, X } from "lucide-react"
import { toast } from "sonner"

import { assignTeacherToClassAction, removeTeacherAssignmentAction } from "@/app/actions/teachers"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"

interface SectionOption { id: string; name: string }
interface ClassOption { id: string; name: string; sections: SectionOption[] }
interface Assignment {
  id: string
  className: string
  sectionName: string
  sessionName: string
}

export function AssignClassForm({
  teacherId,
  sessionId,
  classes,
  assignments,
}: {
  teacherId: string
  sessionId: string
  classes: ClassOption[]
  assignments: Assignment[]
}) {
  const [classId, setClassId] = React.useState("")
  const [sectionId, setSectionId] = React.useState("")
  const [isPending, startTransition] = React.useTransition()
  const selectedClass = classes.find((c) => c.id === classId)

  function handleAssign() {
    if (!classId || !sectionId) return
    startTransition(async () => {
      const result = await assignTeacherToClassAction({ teacherId, classId, sectionId, sessionId })
      if (result.success) {
        toast.success("Class assigned")
        setClassId("")
        setSectionId("")
      } else {
        toast.error(result.error ?? "Could not assign class.")
      }
    })
  }

  function handleRemove(assignmentId: string) {
    startTransition(async () => {
      const result = await removeTeacherAssignmentAction(assignmentId)
      if (result.success) toast.success("Assignment removed")
      else toast.error(result.error ?? "Could not remove assignment.")
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {assignments.length === 0 && (
          <p className="text-muted-foreground text-sm">No classes assigned this session.</p>
        )}
        {assignments.map((a) => (
          <Badge key={a.id} variant="secondary" className="gap-1 py-1 pr-1">
            {a.className} - {a.sectionName}
            <button onClick={() => handleRemove(a.id)} className="hover:bg-muted-foreground/20 rounded-full p-0.5">
              <X className="size-3" />
            </button>
          </Badge>
        ))}
      </div>
      <div className="flex gap-2">
        <Select value={classId} onValueChange={(v) => { setClassId(v); setSectionId("") }}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Class" /></SelectTrigger>
          <SelectContent>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sectionId} onValueChange={setSectionId} disabled={!selectedClass}>
          <SelectTrigger className="w-32"><SelectValue placeholder="Section" /></SelectTrigger>
          <SelectContent>
            {selectedClass?.sections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={handleAssign} disabled={!classId || !sectionId || isPending}>
          {isPending ? <Loader2 className="animate-spin" /> : <Plus />}
          Assign
        </Button>
      </div>
    </div>
  )
}
