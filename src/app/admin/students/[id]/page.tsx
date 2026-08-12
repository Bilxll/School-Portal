import { notFound } from "next/navigation"
import { Copy } from "lucide-react"
import { getStudent } from "@/app/actions/students"
import { listDocuments } from "@/app/actions/documents"
import { EditStudentForm } from "@/components/admin/edit-student-form"
import { CreateAccountDialog } from "@/components/admin/create-account-dialog"
import { DocumentManager } from "@/components/admin/document-manager"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const student = await getStudent(id)

  if (!student) notFound()

  const documents = await listDocuments("student", student.id)

  const currentEnrollment = student.student_enrollments?.find(
    (e) => e.academic_sessions?.is_current
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          {student.photo_url && <AvatarImage src={student.photo_url} alt={student.full_name} />}
          <AvatarFallback className="text-lg">{student.full_name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-xl font-semibold">{student.full_name}</h1>
          <p className="text-muted-foreground text-sm">
            {student.admission_number}
            {currentEnrollment && (
              <> · {currentEnrollment.classes?.name} - {currentEnrollment.sections?.name}</>
            )}
          </p>
        </div>
        <Badge className="ml-auto capitalize" variant={student.status === "active" ? "success" : "outline"}>
          {student.status}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EditStudentForm
            id={student.id}
            fullName={student.full_name}
            dob={student.dob}
            gender={student.gender}
            status={student.status}
          />
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Portal access</CardTitle>
            </CardHeader>
            <CardContent>
              <CreateAccountDialog profileId={student.id} role="student" hasAccount={!!student.user_id} />
            </CardContent>
          </Card>

          <DocumentManager ownerType="student" ownerId={student.id} documents={documents} />

          <Card>
            <CardHeader>
              <CardTitle>Parent / Guardian</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              {student.parents?.father_name && (
                <p><span className="text-muted-foreground">Father:</span> {student.parents.father_name} — {student.parents.father_whatsapp}</p>
              )}
              {student.parents?.mother_name && (
                <p><span className="text-muted-foreground">Mother:</span> {student.parents.mother_name} — {student.parents.mother_whatsapp}</p>
              )}
              {student.parents?.address && (
                <p><span className="text-muted-foreground">Address:</span> {student.parents.address}</p>
              )}
              <p className="text-muted-foreground flex items-center gap-1.5 border-t pt-2 text-xs">
                <Copy className="size-3" /> Parent ID: <code className="bg-muted rounded px-1 py-0.5">{student.parent_id}</code>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
