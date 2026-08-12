import Link from "next/link"
import { GraduationCap, ShieldCheck, Users } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const portals = [
  { href: "/login/admin", title: "Admin", description: "Manage students, fees, and operations.", icon: ShieldCheck },
  { href: "/login/teacher", title: "Teacher", description: "Manage classes and academic results.", icon: Users },
  { href: "/login/student", title: "Student / Parent", description: "View fees, results, and announcements.", icon: GraduationCap },
]

export default function LoginSelectionPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">School Management Portal</h1>
        <p className="text-muted-foreground mt-1 text-sm">Choose your portal to continue</p>
      </div>
      <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
        {portals.map(({ href, title, description, icon: Icon }) => (
          <Link key={href} href={href}>
            <Card className="hover:border-primary/50 h-full transition-colors">
              <CardHeader>
                <Icon className="text-primary mb-2 size-6" />
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
