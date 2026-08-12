"use client"

import Link from "next/link"
import { Users } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { TeacherListItem } from "@/app/actions/teachers"

export function TeachersTable({ teachers }: { teachers: TeacherListItem[] }) {
  if (teachers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <Users className="text-muted-foreground size-8" />
        <p className="font-medium">No teachers found</p>
        <p className="text-muted-foreground text-sm">Try adjusting your search or add a new teacher.</p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Teacher</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Qualification</TableHead>
            <TableHead>Assigned classes</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {teachers.map((t) => (
            <TableRow key={t.id}>
              <TableCell>
                <Link href={`/admin/teachers/${t.id}`} className="flex items-center gap-3">
                  <Avatar className="size-8">
                    {t.photo_url && <AvatarImage src={t.photo_url} alt={t.full_name} />}
                    <AvatarFallback>{t.full_name.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{t.full_name}</span>
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">{t.phone ?? "—"}</TableCell>
              <TableCell className="text-muted-foreground">{t.qualification ?? "—"}</TableCell>
              <TableCell>
                {t.assigned_classes.length > 0
                  ? t.assigned_classes.join(", ")
                  : <span className="text-muted-foreground">Unassigned</span>}
              </TableCell>
              <TableCell>
                <Badge variant={t.status === "active" ? "success" : "outline"} className="capitalize">
                  {t.status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
