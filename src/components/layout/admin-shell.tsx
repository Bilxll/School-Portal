"use client"

import { LayoutDashboard, Users, GraduationCap, School, Wallet, FileText, Megaphone, Settings, ClipboardList, FolderOpen } from "lucide-react"
import { DashboardShell, type DashboardUser, type NavItem } from "@/components/layout/dashboard-shell"
import { GlobalSearch } from "@/components/admin/global-search"

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/admin/students", icon: GraduationCap },
  { label: "Teachers", href: "/admin/teachers", icon: Users },
  { label: "Classes", href: "/admin/classes", icon: School },
  { label: "Fees", href: "/admin/fees", icon: Wallet },
  { label: "Examinations", href: "/admin/exams", icon: ClipboardList },
  { label: "Reports", href: "/admin/reports", icon: FileText },
  { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
  { label: "Documents", href: "/admin/documents", icon: FolderOpen },
  { label: "Settings", href: "/admin/settings", icon: Settings },
]

export function AdminShell({ user, children }: { user: DashboardUser; children: React.ReactNode }) {
  return (
    <DashboardShell navItems={navItems} roleLabel="Admin" user={user} headerExtra={<GlobalSearch />}>
      {children}
    </DashboardShell>
  )
}
