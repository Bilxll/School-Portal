"use client"

import { LayoutDashboard, Wallet, FileText, Megaphone, FolderOpen } from "lucide-react"
import { DashboardShell, type DashboardUser, type NavItem } from "@/components/layout/dashboard-shell"

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "Fees", href: "/student/fees", icon: Wallet },
  { label: "Results", href: "/student/results", icon: FileText },
  { label: "Documents", href: "/student/documents", icon: FolderOpen },
  { label: "Announcements", href: "/student/announcements", icon: Megaphone },
]

export function StudentShell({ user, children }: { user: DashboardUser; children: React.ReactNode }) {
  return (
    <DashboardShell navItems={navItems} roleLabel="Student / Parent" user={user}>
      {children}
    </DashboardShell>
  )
}
