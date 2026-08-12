"use client"

import { LayoutDashboard, Users, ClipboardList, Megaphone, FolderOpen } from "lucide-react"
import { DashboardShell, type DashboardUser, type NavItem } from "@/components/layout/dashboard-shell"

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
  { label: "My Classes", href: "/teacher/classes", icon: Users },
  { label: "Results", href: "/teacher/results", icon: ClipboardList },
  { label: "Documents", href: "/teacher/documents", icon: FolderOpen },
  { label: "Announcements", href: "/teacher/announcements", icon: Megaphone },
]

export function TeacherShell({ user, children }: { user: DashboardUser; children: React.ReactNode }) {
  return (
    <DashboardShell navItems={navItems} roleLabel="Teacher" user={user}>
      {children}
    </DashboardShell>
  )
}
