import { Users } from "lucide-react"
import { getMyClasses } from "@/app/actions/teachers"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function TeacherClassesPage() {
  const rosters = await getMyClasses()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">My Classes</h1>
        <p className="text-muted-foreground text-sm">Your assigned class for the current session.</p>
      </div>

      {rosters.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
          <Users className="text-muted-foreground size-8" />
          <p className="font-medium">No class assigned yet</p>
          <p className="text-muted-foreground text-sm">Once the admin assigns you a homeroom class, it will appear here.</p>
        </div>
      ) : (
        rosters.map((roster) => (
          <Card key={roster.assignment_id}>
            <CardHeader>
              <CardTitle>{roster.class_name} - {roster.section_name}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {roster.students.length === 0 ? (
                <p className="text-muted-foreground text-sm">No students enrolled yet.</p>
              ) : (
                roster.students.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 rounded-md border px-3 py-2">
                    <Avatar className="size-8">
                      {s.photo_url && <AvatarImage src={s.photo_url} alt={s.full_name} />}
                      <AvatarFallback>{s.full_name.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{s.full_name}</p>
                      <p className="text-muted-foreground text-xs">{s.admission_number}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
