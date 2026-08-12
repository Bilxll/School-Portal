"use client"

import Link from "next/link"
import { GraduationCap } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { StudentListItem } from "@/app/actions/students"

const statusVariant: Record<string, "success" | "secondary" | "outline"> = {
  active: "success",
  graduated: "secondary",
  left: "outline",
}

export function StudentsTable({ students }: { students: StudentListItem[] }) {
  if (students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <GraduationCap className="text-muted-foreground size-8" />
        <p className="font-medium">No students found</p>
        <p className="text-muted-foreground text-sm">Try adjusting your search or add a new student.</p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Admission #</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Parent</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {students.map((s) => (
            <TableRow key={s.id} className="cursor-pointer">
              <TableCell>
                <Link href={`/admin/students/${s.id}`} className="flex items-center gap-3">
                  <Avatar className="size-8">
                    {s.photo_url && <AvatarImage src={s.photo_url} alt={s.full_name} />}
                    <AvatarFallback>{s.full_name.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{s.full_name}</span>
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">{s.admission_number}</TableCell>
              <TableCell>
                {s.class_name ? `${s.class_name}${s.section_name ? " - " + s.section_name : ""}` : "—"}
              </TableCell>
              <TableCell className="text-muted-foreground">{s.parent_name ?? "—"}</TableCell>
              <TableCell>
                <Badge variant={statusVariant[s.status] ?? "outline"} className="capitalize">
                  {s.status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
