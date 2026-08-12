import { notFound } from "next/navigation"
import { getTeacher } from "@/app/actions/teachers"
import { listClassesWithSections, listSessions } from "@/app/actions/classes"
import { listDocuments } from "@/app/actions/documents"
import { EditTeacherForm } from "@/components/admin/edit-teacher-form"
import { CreateAccountDialog } from "@/components/admin/create-account-dialog"
import { AssignClassForm } from "@/components/admin/assign-class-form"
import { DocumentManager } from "@/components/admin/document-manager"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default async function TeacherDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [teacher, classes, sessions] = await Promise.all([
    getTeacher(id),
    listClassesWithSections(),
    listSessions(),
  ])

  if (!teacher) notFound()

  const documents = await listDocuments("teacher", teacher.id)

  const currentSession = sessions.find((s) => s.is_current) ?? sessions[0]
  const currentAssignments = (teacher.teacher_class_assignments ?? [])
    .filter((a) => a.academic_sessions?.is_current)
    .map((a) => ({
      id: a.id,
      className: a.classes?.name ?? "",
      sectionName: a.sections?.name ?? "",
      sessionName: a.academic_sessions?.name ?? "",
    }))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          {teacher.photo_url && <AvatarImage src={teacher.photo_url} alt={teacher.full_name} />}
          <AvatarFallback className="text-lg">{teacher.full_name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-xl font-semibold">{teacher.full_name}</h1>
          <p className="text-muted-foreground text-sm">{teacher.qualification ?? "No qualification on file"}</p>
        </div>
        <Badge className="ml-auto capitalize" variant={teacher.status === "active" ? "success" : "outline"}>
          {teacher.status}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EditTeacherForm
            id={teacher.id}
            fullName={teacher.full_name}
            phone={teacher.phone}
            whatsapp={teacher.whatsapp}
            qualification={teacher.qualification}
            status={teacher.status}
          />
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Portal access</CardTitle>
            </CardHeader>
            <CardContent>
              <CreateAccountDialog profileId={teacher.id} role="teacher" hasAccount={!!teacher.user_id} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Class assignment</CardTitle>
            </CardHeader>
            <CardContent>
              {currentSession && (
                <AssignClassForm
                  teacherId={teacher.id}
                  sessionId={currentSession.id}
                  classes={classes}
                  assignments={currentAssignments}
                />
              )}
            </CardContent>
          </Card>

          <DocumentManager ownerType="teacher" ownerId={teacher.id} documents={documents} />
        </div>
      </div>
    </div>
  )
}
