# Folder Structure

```
school-portal/
├── docs/                          # This documentation
│   ├── API.md                      # Server actions reference
│   ├── DEPLOYMENT.md               # Supabase + Vercel deployment guide
│   └── FOLDER_STRUCTURE.md         # This file
│
├── scripts/
│   └── create-admin.mjs            # Bootstraps the one allowed admin account
│
├── supabase/
│   ├── migrations/                 # Applied in numeric order (0001 → 0012)
│   │   ├── 0001_extensions_and_core.sql       # users, school_settings, academic_sessions
│   │   ├── 0002_people.sql                    # parents, students, teachers
│   │   ├── 0003_classes.sql                   # classes, sections, subjects, enrollments, assignments
│   │   ├── 0004_fees.sql                      # fee_structures, vouchers, discounts, installments, ledger
│   │   ├── 0005_academics.sql                 # exams, exam_results, report_cards
│   │   ├── 0006_comms_docs.sql                # announcements, documents, notifications, whatsapp_logs, audit_logs
│   │   ├── 0007_rls_policies.sql              # every RLS policy, for every table
│   │   ├── 0008_functions_automation.sql      # apply_late_fees() + payment-approval trigger
│   │   ├── 0009_single_admin_constraint.sql   # DB-level "only one admin" enforcement
│   │   ├── 0010_storage_payment_screenshots.sql
│   │   ├── 0011_storage_documents.sql
│   │   └── 0012_storage_branding.sql
│   └── seed.sql                    # Sample data for local dev/demo (not for production)
│
└── src/
    ├── app/                        # Next.js App Router — routes, layouts, server actions
    │   ├── actions/                 # Server Actions, one file per domain (see docs/API.md)
    │   │   ├── academics.ts
    │   │   ├── announcements.ts
    │   │   ├── auth.ts
    │   │   ├── classes.ts
    │   │   ├── documents.ts
    │   │   ├── fees.ts
    │   │   ├── finance.ts
    │   │   ├── payments.ts
    │   │   ├── search.ts
    │   │   ├── settings.ts
    │   │   ├── students.ts
    │   │   ├── teachers.ts
    │   │   └── users.ts
    │   │
    │   ├── admin/                   # Admin portal (role-protected by admin/layout.tsx)
    │   │   ├── announcements/
    │   │   ├── classes/
    │   │   ├── dashboard/
    │   │   ├── documents/
    │   │   ├── exams/[id]/
    │   │   ├── fees/
    │   │   │   ├── payments/         # Payment verification queue
    │   │   │   └── vouchers/[id]/
    │   │   ├── reports/              # Finance dashboard + reports
    │   │   ├── settings/
    │   │   ├── students/[id]/
    │   │   ├── teachers/[id]/
    │   │   ├── layout.tsx            # requireRole("admin") + AdminShell
    │   │   ├── loading.tsx           # Applies to every /admin/* route without a closer one
    │   │   └── error.tsx             # Per-portal error boundary (keeps the sidebar visible)
    │   │
    │   ├── teacher/                 # Teacher portal — same layout/loading/error pattern
    │   │   ├── announcements/
    │   │   ├── classes/              # "My Classes" — own homeroom roster
    │   │   ├── dashboard/
    │   │   ├── documents/
    │   │   └── results/              # Mark entry
    │   │
    │   ├── student/                 # Student/Parent portal — same pattern
    │   │   ├── announcements/
    │   │   ├── dashboard/
    │   │   ├── documents/
    │   │   ├── fees/
    │   │   └── results/[examId]/     # Individual report card view
    │   │
    │   ├── login/                   # Public — no layout auth guard
    │   │   ├── admin/, teacher/, student/    # Per-role login forms
    │   │   ├── forgot-password/
    │   │   ├── update-password/
    │   │   └── page.tsx              # Portal selection screen
    │   │
    │   ├── receipts/[voucherId]/    # Shared print-friendly receipt (role decided by RLS)
    │   ├── auth/callback/route.ts   # Handles Supabase Auth email redirect links
    │   ├── layout.tsx               # Root layout — theme + query providers, toaster
    │   ├── page.tsx                 # Redirects to /login
    │   ├── globals.css              # Design tokens (light/dark mode)
    │   ├── not-found.tsx            # Global 404
    │   └── error.tsx                # Global error boundary (outside any portal shell)
    │
    ├── components/
    │   ├── ui/                      # shadcn/ui primitives (hand-configured, see README)
    │   ├── admin/                   # Admin-only components (dialogs, tables, forms)
    │   ├── student/                 # Student-only components
    │   ├── teacher/                 # Teacher-only components
    │   ├── shared/                  # Used by 2+ portals (announcements feed, documents list,
    │   │                             #  page skeleton, error boundary)
    │   ├── auth/                    # login-form.tsx (shared across the 3 role logins)
    │   ├── layout/                  # dashboard-shell.tsx (generic) + admin/teacher/student-shell.tsx
    │   └── providers/               # theme-provider.tsx, query-provider.tsx
    │
    ├── lib/
    │   ├── supabase/
    │   │   ├── client.ts             # Browser Supabase client
    │   │   ├── server.ts             # Server Component / Server Action Supabase client
    │   │   ├── admin.ts              # Service-role client — server-only, bypasses RLS
    │   │   └── middleware.ts         # Session refresh + role-based route protection
    │   ├── auth/
    │   │   └── get-current-user.ts   # getCurrentUser(), requireRole()
    │   ├── action-types.ts           # Shared FormActionResult type
    │   ├── document-types.ts         # DOC_TYPE_LABELS (plain data, importable from Client Components)
    │   ├── export-xlsx.ts            # Client-side Excel export (SheetJS)
    │   └── utils.ts                  # cn() class-merging helper
    │
    └── types/
        └── database.ts               # Hand-written Supabase types matching the schema exactly
                                       # (see README for why, and how to replace with generated types)
```

## Where things live, by "I want to add X" question

| If you're adding... | It goes in... |
|---|---|
| A new database table or column | A new file in `supabase/migrations/`, numbered after the last one |
| A new RLS policy | Either the new migration above, or a fresh migration if it's for existing tables |
| A new server-side operation (query or mutation) | The matching domain file in `src/app/actions/` |
| A new admin page | `src/app/admin/<name>/page.tsx` + a nav entry in `src/components/layout/admin-shell.tsx` |
| A new reusable UI piece used by only one portal | `src/components/<portal>/` |
| A new reusable UI piece used by 2+ portals | `src/components/shared/` |
| A new shadcn-style primitive (e.g. a component the CLI would generate) | `src/components/ui/` — write it by hand in the same style as the existing ones (see README: the CLI can't reach `ui.shadcn.com` in some environments) |
| A new type shared across the app | `src/lib/` (plain data/types) — never inside `src/app/actions/*.ts` files, since those are `"use server"` modules that can only export async functions |
