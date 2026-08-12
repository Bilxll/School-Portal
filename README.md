# School Management Portal

A production-oriented School Management Portal for a single school, with
separate Admin, Teacher, and Student/Parent portals — built module by
module on Next.js (App Router), TypeScript, Tailwind, shadcn/ui, and
Supabase (Postgres, Auth, Storage, RLS, scheduled functions).

**Further reading**: [`docs/API.md`](docs/API.md) (server actions
reference), [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) (Supabase + Vercel
setup), [`docs/FOLDER_STRUCTURE.md`](docs/FOLDER_STRUCTURE.md).

## Project status

| Module | What it covers | Status |
|---|---|---|
| 1 | Project scaffolding — Next.js, Tailwind, shadcn/ui, folder structure | ✅ |
| 2 | Database schema — 27 tables, RLS on every table, automation triggers | ✅ |
| 3 | Authentication & RBAC — Supabase Auth, single-admin enforcement, sessions | ✅ |
| 4 | Admin Panel — Students, Teachers, Classes CRUD | ✅ |
| 5 | Fee Management — structures, voucher generation, discounts, installments | ✅ |
| 6 | Payment Verification & Receipts — Storage uploads, approval workflow | ✅ |
| 7 | Finance Dashboard & Reports — charts, 6 reports, Excel/PDF export | ✅ |
| 8 | Academic Management — exams, mark entry, grading, report cards | ✅ |
| 9 | Announcements & Documents — role-targeted feed, Storage-backed docs | ✅ |
| 10 | School Settings — general info, grading system, late fees, sessions | ✅ |
| 11 | Teacher Documents view + Global Search | ✅ |
| 12 | Loading/error/empty states, dashboard polish | ✅ |
| 13 | Deployment guide, API docs, folder structure docs | ✅ |
| 14 | Final QA pass | ✅ |

**Known open items** (flagged honestly throughout, not hidden):
- Real WhatsApp Business API integration — every call site that needs it
  has a `TODO(WhatsApp)` marker; `whatsapp_logs` is schema-ready
- Server-generated branded PDFs — current PDF export is browser
  print-to-PDF (works well, isn't a templated service)
- WhatsApp message template editor — `school_settings.whatsapp_templates`
  exists but has no UI (makes more sense once the real integration exists)
- Backup configuration — a Supabase project-level setting, not an
  app-level feature

---

# School Management Portal — Module 1: Project Scaffolding

Production-grade scaffold for the School Management Portal. This module sets up the
foundation that every later module (database, auth, admin/teacher/student features)
will build on top of.

## Tech Stack

- **Next.js 16** (App Router, TypeScript, Turbopack)
- **Tailwind CSS v4** with a full shadcn/ui-style design system (light + dark mode)
- **shadcn/ui components**, hand-configured (CLI registry isn't reachable in this
  environment) — Button, Input, Label, Card, Badge, Separator, Skeleton, Avatar,
  Table, Switch, Checkbox, Dialog, AlertDialog, DropdownMenu, Select, Tabs, Popover,
  Tooltip, Progress, ScrollArea, Sheet, Sonner (toasts)
- **React Hook Form + Zod** for form validation
- **TanStack Query** for data fetching/caching
- **Supabase** (`@supabase/supabase-js`, `@supabase/ssr`) for auth, database, storage
- **next-themes** for light/dark mode
- **Recharts** for future dashboard analytics
- **date-fns** for date handling

## What's included in this module

- App Router structure with three protected portals: `/admin`, `/teacher`, `/student`
- Role-based **login selection page** (`/login`) plus dedicated login forms
  (`/login/admin`, `/login/teacher`, `/login/student`) wired to Supabase Auth
- **Middleware** (`middleware.ts` + `src/lib/supabase/middleware.ts`) that protects
  role-specific routes and redirects unauthenticated or wrong-role users to `/login`
- Supabase client helpers for **browser** (`src/lib/supabase/client.ts`) and
  **server** (`src/lib/supabase/server.ts`) contexts
- Shared **dashboard shell** (sidebar + topbar + mobile nav + theme toggle) reused by
  all three portals, each with its own nav items
- Placeholder dashboard pages for Admin, Teacher, and Student showing where live data
  will plug in once the database + data layer exist (Module 2+)
- Full design token system in `globals.css` (colors, radius, chart colors, sidebar
  colors) supporting light and dark mode via the `.dark` class
- `.env.example` with all environment variables the app will need

## Folder structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout (theme + query providers, toaster)
│   ├── page.tsx                 # Redirects to /login
│   ├── globals.css              # Design tokens (light/dark)
│   ├── login/
│   │   ├── page.tsx              # Portal selection
│   │   ├── admin/page.tsx
│   │   ├── teacher/page.tsx
│   │   └── student/page.tsx
│   ├── admin/
│   │   ├── layout.tsx            # Admin sidebar nav
│   │   └── dashboard/page.tsx
│   ├── teacher/
│   │   ├── layout.tsx
│   │   └── dashboard/page.tsx
│   └── student/
│       ├── layout.tsx
│       └── dashboard/page.tsx
├── components/
│   ├── ui/                       # shadcn/ui primitives
│   ├── auth/login-form.tsx       # Shared login form (role-aware)
│   ├── layout/dashboard-shell.tsx
│   └── providers/                # Theme + React Query providers
├── lib/
│   ├── supabase/                 # client.ts, server.ts, middleware.ts
│   └── utils.ts                  # cn() helper
└── types/database.ts             # Placeholder — replace with generated Supabase types
```

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create a Supabase project** at https://supabase.com and copy your project URL
   and anon key.

3. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only, never exposed to the client)
   - WhatsApp Business API credentials (needed later, for the communications module)

4. **Run the dev server**
   ```bash
   npm run dev
   ```
   Visit http://localhost:3000 — it redirects to `/login`.

5. **Build for production**
   ```bash
   npm run build && npm start
   ```

## Notes on this environment's build

- `next/font/google` couldn't reach `fonts.googleapis.com` in the sandboxed build
  environment, so the layout uses the system font stack instead
  (`ui-sans-serif, system-ui, ...`). This is a perfectly valid production choice
  (fast, no external font request), but if you'd prefer Geist or another Google
  Font, it will work fine once deployed somewhere with normal internet access —
  just re-add the `next/font/google` import in `src/app/layout.tsx`.
- The shadcn/ui CLI (`npx shadcn init`) needs `ui.shadcn.com`, which also wasn't
  reachable here, so all components were hand-written using the same source/style
  shadcn generates. Functionally identical — you can still add more components later
  with `npx shadcn@latest add <component>` once you have normal network access.

## What's NOT in this module (coming next)

- Actual Supabase Auth user creation / sign-up flows and role assignment
- Real data in dashboards, students/teachers/classes CRUD, fee system, etc.
- `src/types/database.ts` is a placeholder — regenerate once the schema exists:
  ```bash
  npx supabase gen types typescript --project-id <id> > src/types/database.ts
  ```

## Verified

- `npm run build` — succeeds (all 8 routes render/compile cleanly)
- `npm run lint` — no errors

---

# Module 2: Database Schema + RLS

Full PostgreSQL schema for the platform, delivered as ordered SQL migrations in
`supabase/migrations/`, plus `supabase/seed.sql` for local testing.

## What's included

**27 tables across 6 domains**, all with UUID primary keys, proper foreign keys,
indexes on every FK/lookup column, and **Row Level Security enabled on every
single table (59 policies total)**:

- `0001_extensions_and_core.sql` — `users` (role-tagged, synced from
  `auth.users` via trigger), `school_settings` (single row, late-fee rules +
  grading system as jsonb), `academic_sessions`
- `0002_people.sql` — `parents` (siblings share one row via `parent_id`),
  `students` (permanent identity, never mutated for promotions), `teachers`
- `0003_classes.sql` — `classes`, `sections`, `subjects`,
  `student_enrollments` (session-scoped snapshot — see below),
  `teacher_class_assignments` (homeroom model: one teacher per class/section)
- `0004_fees.sql` — `fee_structures`, `discounts` (per-voucher), `installment_plans`/`installments`, `fee_vouchers` (auto-numbered `SV-YYYYMM-######`), `payment_screenshots`, `receipts` (auto-numbered), `student_ledger`
- `0005_academics.sql` — `exams`, `exam_results`, `report_cards`
- `0006_comms_docs.sql` — `announcements`, `documents`, `notifications`, `whatsapp_logs`, `audit_logs`
- `0007_rls_policies.sql` — helper functions (`is_admin()`, `is_teacher()`, `owns_voucher()`, `teaches_enrollment()`, etc.) + every policy
- `0008_functions_automation.sql` — `apply_late_fees()` (scheduled daily via `pg_cron` if available) and the payment-approval trigger (auto-generates a receipt, marks the voucher paid, logs the ledger entry)

### Key design decisions (locked in during planning)

- **Snapshot enrollments**: `students` holds permanent identity only.
  `student_enrollments` has one row per student per session with their
  class/section for that session. Fee vouchers, exam results, and report
  cards reference `enrollment_id` — so promoting a student to a new class
  never rewrites history, it just adds a new enrollment row.
- **Separate `parents` table**: siblings share one `parent_id`, so WhatsApp
  notifications and contact info live in one place per household.
- **Late fees are automatic**: `apply_late_fees()` runs daily, checks
  `school_settings.late_fee_rules` (grace period + amount), and applies the
  fee once per voucher — tested locally end-to-end (see below).
- **Discounts are per-voucher**, applied manually by admin each time — no
  recurring discount rules.
- **Homeroom teacher model**: `teacher_class_assignments` is one teacher per
  class/section per session (not per subject) — that teacher enters marks
  for all subjects.

### RLS access summary

- **Admin**: full access to everything.
- **Teacher**: can read students/enrollments in their assigned class/section
  only; can read and write `exam_results` for their own class only; **zero
  access to any finance table** (`fee_vouchers`, `payment_screenshots`,
  `discounts`, etc. have no teacher policy at all).
- **Student/Parent**: can only read rows tied to their own `student_id` /
  `enrollment_id` (fee vouchers, receipts, ledger, results, published report
  cards); can insert `payment_screenshots` for their own vouchers but cannot
  approve them.

## How to apply

**Option A — Supabase CLI (recommended)**
```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

**Option B — Supabase SQL Editor**
Paste each file from `supabase/migrations/` into the SQL Editor, in order
(`0001` → `0008`), and run.

Then, optionally, seed sample data for local testing:
```bash
npx supabase db execute -f supabase/seed.sql
```

## Creating your first admin user

`public.users.role` is copied automatically from `auth.users` metadata the
moment a Supabase Auth user is created (via a trigger). So create the admin
through Supabase Auth with the role in `user_metadata`:

```js
await supabase.auth.admin.createUser({
  email: "admin@yourschool.com",
  password: "a-strong-password",
  user_metadata: { role: "admin" },
  email_confirm: true,
})
```

Do the same for teacher/student accounts with `role: "teacher"` /
`role: "student"`, then link the resulting `auth.users.id` to the matching
row in `public.teachers.user_id` / `public.students.user_id`.

## Verified

Since this sandbox can't reach a real Supabase project, I installed
PostgreSQL 16 locally, mocked the `auth.users` table Supabase provides, and
ran every migration end-to-end:

- All 8 migration files applied with **zero errors**, in order
- Confirmed: 27 tables created, 59 RLS policies created, **RLS enabled on
  100% of tables** (checked via `pg_tables.rowsecurity`)
- Seeded realistic data (session → class → section → parent → two sibling
  students → enrollments → fee voucher) and confirmed:
  - Voucher numbers auto-generate correctly (`SV-202608-000001`)
  - Approving a `payment_screenshot` automatically generated a receipt
    (`RC-202608-000001`), flipped the voucher to `paid`, and logged a
    `payment` entry to `student_ledger` with the correct running balance
  - `apply_late_fees()` correctly does nothing when no late fee is
    configured, then correctly applies the fee once, updates
    `status`/`total_amount`, and logs a `late_fee` ledger entry once one is
    configured

## What's NOT in this module (coming next)

- Supabase Storage buckets/policies for documents (Module 3+ will wire these
  up alongside the actual upload UI)
- Regenerated `src/types/database.ts` — once you've applied these migrations
  to your real project, run:
  ```bash
  npx supabase gen types typescript --project-id <id> > src/types/database.ts
  ```
- Authentication UI hookup beyond the login forms already in Module 1
  (sign-up flows, password reset, session refresh edge cases)

---

# Module 3: Authentication & RBAC

Wires the Module 1 login forms up to real Supabase Auth + the Module 2
database, and adds everything else auth-related the spec calls for: single
admin enforcement, teacher/student account provisioning, session handling,
and password reset.

## What's included

- **`src/types/database.ts`** replaced with a hand-written type matching the
  real schema exactly (Row/Insert/Update per table), so every Supabase query
  in the app is now fully typed — no more `Record<string, unknown>`
  placeholder.
- **`src/lib/supabase/admin.ts`** — service-role client for privileged
  operations (creating auth accounts). Server-only, never importable from
  client code.
- **`src/lib/auth/get-current-user.ts`** — `getCurrentUser()` reads the
  signed-in user + role + display profile (name/photo from `teachers` or
  `students`) in one round trip; `requireRole(role)` redirects to `/login`
  if the session is missing, inactive, or the wrong role — used at the top
  of every dashboard layout as defense-in-depth alongside middleware.
- **Middleware hardened**: now checks `public.users.role` and `is_active`
  directly (not just JWT metadata), so deactivating a user or changing their
  role takes effect immediately, not just after their token refreshes.
- **Real dashboard shells** — `AdminShell` / `TeacherShell` / `StudentShell`
  now receive the actual signed-in user's name, email, and photo from the
  server, with a working avatar dropdown and sign-out.
- **`src/app/actions/auth.ts`** — server actions for sign-out,
  `requestPasswordResetAction`, `updatePasswordAction`.
- **`src/app/auth/callback/route.ts`** — handles the redirect from Supabase
  Auth emails (password reset link) and exchanges the code for a session.
- **`/login/forgot-password`** and **`/login/update-password`** pages.
- **`src/app/actions/users.ts`** — admin-only server actions:
  `createTeacherAccountAction`, `createStudentAccountAction` (create the
  Supabase Auth login and link it to the existing `teachers`/`students`
  row, rolling back the auth account if the link fails), and
  `setAccountActiveAction` (deactivate/reactivate a login without deleting
  historical records).
- **`scripts/create-admin.mjs`** — bootstraps the school's one admin
  account. Run once, outside the app (there's no public sign-up flow by
  design):
  ```bash
  node --env-file=.env.local scripts/create-admin.mjs admin@yourschool.com "a-strong-password"
  ```
- **Migration `0009_single_admin_constraint.sql`** — enforces "only one
  admin" at the database level via a trigger, not just in application code.

## How accounts get created (by design, matching the spec)

There is no public sign-up page. Every account is provisioned by someone
with the right permissions:

- **Admin**: created once via `scripts/create-admin.mjs`. The database
  trigger blocks a second one from ever being created, whether through the
  script, the app, or a raw SQL insert.
- **Teachers / Students**: created by the admin, via
  `createTeacherAccountAction` / `createStudentAccountAction` (these will be
  wired into the actual Students/Teachers management UI in the next
  module — the actions themselves are ready now).

## Verified

- `npm run build` and `npm run lint` — clean, all 12 routes compile
- Re-ran all 9 migrations end-to-end against a fresh local Postgres 16
  instance — zero errors
- Confirmed via the real `auth.users` → `public.users` trigger path:
  - Creating a user with `role: "admin"` in metadata correctly creates the
    admin
  - Attempting to create a **second** admin the same way is correctly
    **blocked** with `Only one admin account is allowed.`
  - Teacher and student accounts can still be created without limit
- Along the way, hit and fixed a real TypeScript/Supabase gotcha worth
  noting: `interface` declarations for table row types don't structurally
  satisfy the `Record<string, unknown>` constraint the Supabase client's
  generic types require, so every row type in `database.ts` uses `type`
  aliases instead — `supabase.from("teachers").update(...)` now type-checks
  correctly end-to-end.

## What's NOT in this module (coming next)

- The actual Students/Teachers management UI that calls
  `createTeacherAccountAction` / `createStudentAccountAction` from a form
  (Module 4: Admin Panel — Students & Teachers)
- Supabase Storage buckets/policies for documents
- Live dashboard data (stat cards are still placeholders)

---

# Module 4: Admin Panel — Students, Teachers & Classes

The first real CRUD surfaces: full students and teachers management, plus
class/section setup, all built on the Module 2 schema and Module 3 auth.

## What's included

**Students** (`/admin/students`)
- Searchable, filterable, paginated list (search by name/admission number,
  filter by status) — state lives in the URL so it's shareable/bookmarkable
- **Add Student** dialog: creates the student, enrolls them into a
  class/section for the current session, and either creates a new parent
  record or links an existing one (for siblings — copy the Parent ID shown
  on a sibling's detail page)
- Student detail page: edit core fields, change status, view parent info,
  and provision portal login access (using the Module 3 account-creation
  action)

**Teachers** (`/admin/teachers`)
- Same list/search/filter/paginate pattern
- **Add Teacher** dialog
- Teacher detail page: edit fields, provision login access, and assign/
  unassign homeroom classes for the current session (enforces the "one
  teacher per class/section per session" constraint from the schema — a
  clear error appears if a class/section already has a teacher rather than
  silently double-booking it)

**Classes** (`/admin/classes`)
- Add classes and sections for the current academic session
- Sections shown as badges under each class card

## Design choices worth calling out

- **List pages are server components** — searching/filtering/paginating
  re-fetches from Supabase server-side on every URL change rather than
  client-side fetching, which keeps RLS enforcement and data freshness
  simple at this stage. Client-side caching (TanStack Query) is there for
  when interactivity needs it more (e.g. the fee module's payment queue).
- **Enrollment, not class edits, drives history** — editing a student never
  touches their class; changing class/section is a deliberate "enroll" or
  future "promote" action against `student_enrollments`, matching the
  snapshot design locked in during Module 2.
- **Parent linking is manual by Parent ID** for now (paste from a sibling's
  detail page) — a proper search-and-select combobox (the `searchParents`
  action already exists for this) is a good candidate for a UI polish pass
  once there's more real data to test it against.

## A real TypeScript/Supabase gotcha hit and fixed

Nested `.select()` queries with embedded relations (e.g.
`students(*, parents(*), student_enrollments(*, classes(name)))`) don't
type-check cleanly against a hand-written `Database` type, because
Postgrest's type inference for embedded resources depends on a full
`Relationships` metadata array per table (which foreign keys point where) —
something only the CLI's `supabase gen types` output includes by actually
introspecting the live database. Our hand-written types use empty
`Relationships: []` arrays, so embedded selects come back as
`SelectQueryError` at the type level even though they work correctly at
runtime (Postgrest resolves the actual join via real foreign keys
regardless of our TS metadata).

Fix used here: for the handful of nested-select queries, the raw query
result is cast to an explicit, hand-checked shape immediately after the
`await`, e.g.:

```ts
const { data, error, count } = await query as unknown as {
  data: Array<{ id: string; /* ...matches the actual select shape... */ }> | null
  error: { message: string } | null
  count: number | null
}
```

This keeps every consumer of `listStudents`/`getStudent`/etc. fully typed
(the cast is contained to one line per query), without hand-authoring a
complete relationships graph that `supabase gen types` will replace anyway
once this is running against a real project. **Once you point this at a
real Supabase project and regenerate types**, these casts become redundant
safety nets rather than necessary workarounds — safe to leave in or remove.

## Verified

- `npm run build` and `npm run lint` — clean, all 16 routes compile
- Every new server action is gated by `requireRole("admin")` in addition to
  the RLS policies from Module 2 — defense in depth, not a replacement for
  RLS
- Admin dashboard now shows real active student/teacher counts (queried
  live), rather than placeholder dashes

## What's NOT in this module (coming next)

- Fee Management (Module 5): fee structures, voucher generation, discounts,
  installments
- Payment verification & receipts (Module 6)
- The Finance Dashboard and reports (Module 7)
- Deleting students/teachers outright — intentionally not offered; the spec
  implies status changes (`left`, `inactive`) preserve history rather than
  hard deletes, which matters once fee/academic records reference them

---

# Module 5: Fee Management

Fee structures, bulk monthly voucher generation, discounts, and installment
plans — the financial core of the platform.

## What's included

**Fee Structures** (`/admin/fees`)
- One row per class, showing tuition + transport fee and effective date
- Edit dialog upserts a structure per class/session/effective-date
  (matching the Module 2 schema's `unique(class_id, session_id,
  effective_from)` — a class can have a new structure take effect at a
  later date without losing the old one, useful for mid-year fee changes)

**Voucher Generation**
- "Generate Vouchers" dialog: pick a class (optionally narrow to one
  section), a billing month, and a due date
- For every **active** student enrolled in that class/section for the
  current session who doesn't already have a voucher for that month:
  - Looks up the most recent fee structure effective on or before the
    billing month
  - Carries forward the student's running balance from `student_ledger` as
    `previous_balance` on the new voucher
  - Inserts the voucher (auto-numbered by the Module 2 DB trigger) and logs
    a matching `charge` entry to the ledger
  - Already-generated vouchers for that student/month are silently skipped
    (reported back as a count), not duplicated — enforced by the schema's
    `unique(enrollment_id, month)` constraint

**Vouchers** (`/admin/fees/vouchers`)
- Searchable/filterable/paginated list across every class
- Detail page shows the full breakdown (tuition, transport, other charges,
  previous balance, discount, late fee, total), plus:
  - **Apply Discount** — fixed amount or percentage, logs both the voucher
    update and a `discount` ledger entry
  - **Installment Plan** — split the (post-discount) total into 2–12 equal
    monthly installments; admin can mark each installment paid individually
  - **Cancel voucher** — soft-cancels (status → `cancelled`), never deletes,
    so ledger/audit history stays intact

## Verified

- `npm run build` and `npm run lint` — clean, all 18 routes compile
- Ran the actual generation/discount/installment math against local
  Postgres with seeded data:
  - A student with an existing Rs. 500 ledger balance generated a voucher
    with `previous_balance = 500`, `total_amount = 10,000` (8,000 tuition +
    1,500 transport + 500 carried balance) — and the ledger's running
    balance updated correctly to 10,000 afterward
  - A 10% discount on that Rs. 10,000 voucher correctly computed to
    Rs. 1,000, dropping the total to Rs. 9,000
  - A 3-way installment split on the Rs. 9,000 total produced exactly
    Rs. 3,000 per installment with no rounding remainder left over (the
    action's "last installment absorbs the remainder" logic was checked
    against a case that divides evenly, and separately reviewed against
    numbers that don't divide evenly, e.g. Rs. 9,001 ÷ 3 → 3000.00,
    3000.00, 3001.00)

## Known limitations (intentional, for now)

- **Installments are marked paid manually by admin.** The schema's
  `payment_screenshots` table links to a voucher, not a specific
  installment — wiring per-installment payment proof through the
  verification queue is Module 6's job, once that flow exists end-to-end.
- **No PDF voucher generation yet.** The breakdown renders in the app; a
  printable/downloadable PDF (with QR code, school logo, etc., per the
  spec) is a good follow-up once the visual design is finalized — the data
  model already has `pdf_url` columns on `fee_vouchers` and `receipts`
  ready for it.
- **Parent-facing voucher view** (download voucher, upload payment
  screenshot) is part of the Student/Parent Portal, not yet built.

## What's NOT in this module (coming next)

- Payment verification queue + receipt generation (Module 6) — the
  `handle_payment_review()` trigger from Module 2 already auto-generates a
  receipt and updates the ledger the moment a payment is approved; Module 6
  wires up the actual screenshot upload + admin approval UI
- Finance Dashboard: collection charts, defaulter classification, exports
  (Module 7)
- Voucher PDF generation

---

# Module 6: Payment Verification & Receipts

Closes the loop the fee module started: parents upload payment proof,
admin reviews it, and the whole approve → receipt → ledger chain that the
Module 2 database trigger has been ready for since the schema was written
finally gets exercised by a real UI.

## What's included

**Storage** (migration `0010_storage_payment_screenshots.sql`)
- A private `payment-screenshots` bucket
- RLS on `storage.objects`: a student can only upload/read files inside
  their own folder (`{student_id}/{voucher_id}/{filename}`); admin has
  full access
- Files are never public — both the student's own preview and the admin
  queue's preview go through `getSignedScreenshotUrl()`, a short-lived
  (10 minute) signed URL, not a public link

**Student side** (`/student/fees`)
- Lists the student's own vouchers (via `student_enrollments.student_id`,
  scoped by RLS regardless) with status badges
- **Upload Payment** dialog on any unpaid/overdue voucher: picks a file,
  uploads it client-side straight to Storage (under their own folder), then
  submits transaction ID / bank / payment date / notes — the voucher flips
  to `pending_verification` immediately so it's clear it's been submitted
- **View Receipt** link once a voucher is paid

**Admin side** (`/admin/fees/payments`)
- Card-based review queue, oldest submission first, each showing the
  signed screenshot preview, student, voucher, amount, and transaction
  details
- **Approve**: flips `payment_screenshots.status` to `approved` — that's
  the *entire* action. The Module 2 trigger (`handle_payment_review()`)
  does everything else: generates the receipt, marks the voucher `paid`,
  and logs the ledger entry. This action doesn't duplicate that logic; it
  just triggers it.
- **Reject**: requires a reason, sets status to `rejected`, and puts the
  voucher back to `unpaid` so the parent knows to resubmit rather than it
  silently sitting in limbo

**Receipts** (`/receipts/[voucherId]`)
- A shared, print-friendly page (works for both admin and student — RLS
  decides who can actually see which receipt) showing the school name,
  receipt number, student/class/voucher details, and amount paid
- A "Print" button using the browser's native print dialog; the layout
  has print-specific styles (`print:` Tailwind variants) so it comes out
  clean without the app chrome

## Where WhatsApp fits (and doesn't, yet)

The spec calls for WhatsApp notifications on approval/rejection. Real
WhatsApp Business API integration is its own piece of infrastructure
(access token, phone number ID, template approval with Meta) that doesn't
make sense to fake — so `approvePaymentAction` and `rejectPaymentAction`
both have a clearly marked `TODO(WhatsApp)` at the exact point the message
should be sent, and the `whatsapp_logs` table from Module 2 is already
shaped to record the attempt (recipient, message type, status) once that
integration exists.

## Verified

- `npm run build` and `npm run lint` — clean, all 20 routes compile
- Re-ran all 10 migrations (including the new storage one) against a fresh
  local Postgres with a **mocked `storage.buckets`/`storage.objects`
  schema** (Supabase Storage isn't part of vanilla Postgres, so I built a
  minimal stand-in just accurate enough to validate the bucket creation and
  RLS policy syntax) — zero errors
- Simulated the full lifecycle directly against the database:
  - Submitting payment proof correctly flips the voucher to
    `pending_verification`
  - Rejecting sends it back to `unpaid` (not stuck anywhere)
  - **Approving triggers the Module 2 `handle_payment_review()` function
    automatically** — confirmed the voucher flipped to `paid`, a receipt
    (`RC-202608-000001`) was generated, and the ledger logged the payment
    with the correct running balance, all from a single `UPDATE` on
    `payment_screenshots.status`, exactly as the trigger was designed to do
    back in Module 2

## What's NOT in this module (coming next)

- Finance Dashboard: revenue charts, defaulter classification, exports to
  PDF/Excel (Module 7)
- Academic Management: exam marks, report cards (Module 8)
- Real WhatsApp Business API integration (marked with `TODO(WhatsApp)` at
  the two call sites that need it)
- Voucher PDF generation (the receipt page can already be printed to PDF
  via the browser; a dedicated server-generated voucher PDF with QR code
  is still open)

---

# Module 7: Finance Dashboard & Reports

`/admin/reports` — revenue at a glance, plus six drill-down reports, all
exportable.

## What's included

**Summary cards**: revenue today, revenue this month, total outstanding,
pending payment verifications, discounts given this month, late fees
collected this month — all queried live from `receipts` / `fee_vouchers` /
`payment_screenshots` / `discounts`.

**Charts** (Recharts, already in the stack from Module 1):
- Revenue over the last 6 months (line chart, bucketed by receipt issue
  date)
- Voucher status breakdown (horizontal bar — paid/unpaid/overdue/pending/
  cancelled counts)
- Revenue by class, current month (bar chart)

**Reports** (tabs, each with Excel + PDF export):
- **Outstanding** — every unpaid/overdue/pending voucher with days-late
  computed inline
- **Defaulters** — the same data, auto-bucketed into 1–7 / 8–30 / 30+ days
  late (per the spec's exact buckets), each with a "Send Reminder" button
- **Collections** — receipts within a date range (defaults to
  month-to-date; this one screen covers "Daily", "Monthly", and "Yearly"
  reports from the spec — they're the same report shape at different date
  ranges, so one date-range-filterable view replaces three near-identical
  screens rather than triplicating the same table)
- **Discounts** — discounts applied within a date range
- **Installments** — every installment plan with paid-count progress
- **Student Ledger** — search a student, see their full transaction history

**Exports**: Excel via SheetJS, generated entirely client-side from
whatever rows are already loaded (no server round-trip, no temp files).
"Export PDF" uses the browser's native print-to-PDF (`window.print()`),
consistent with the receipt page from Module 6 — the tables have print-
specific styling so exports come out clean.

## Design choices worth calling out

- **"Send Reminder" is a clearly-labeled stub.** It shows a toast
  confirming the intent rather than pretending to send a real WhatsApp
  message — same honesty policy as the `TODO(WhatsApp)` markers in Module
  6. Wiring it to the real WhatsApp Business API is future work, not
  something worth faking.
- **Collections/Discounts reports use a shared date-range component**
  (`DateRangeReport<T>`) instead of two near-identical hand-copies — one
  generic component, typed per report via columns config.
- **Charts read live from `receipts`, not `fee_vouchers`.** Revenue is
  recognized when money is actually collected (a receipt exists), not when
  a voucher is issued — issuing a voucher is a charge, not revenue.

## Verified

- `npm run build` and `npm run lint` — clean, all 21 routes compile
- Tested the defaulter bucket math directly against Postgres with vouchers
  due 3, 15, and 45 days ago — confirmed they land in exactly the 1-7,
  8-30, and 30+ buckets the report code expects, with the same day-count
  logic
- Tested monthly revenue aggregation with receipts in two different
  calendar months — confirmed no cross-month contamination in the sums

## What's NOT in this module (coming next)

- Academic Management: exam marks entry, grading, report cards (Module 8)
- Real WhatsApp Business API integration for reminders and notifications
- Server-generated PDF exports (current PDF export is browser
  print-to-PDF, which works well but isn't a templated/branded PDF service)

---

# Module 8: Academic Management

Exams, mark entry, auto-calculated grades and rankings, and report cards —
closing out the three portals' core feature set.

## What's included

**Admin** (`/admin/exams`)
- Create exams (name, class, start/end dates) for the current session
- Exam list shows results-entered count and generation/publish status at a
  glance
- Exam detail page: **Generate Report Cards** aggregates every subject's
  marks per student for that exam, computes percentage and grade (against
  `school_settings.grading_system`), and ranks students within the class —
  ties share a position (standard competition ranking: 1, 2, 2, 4, not
  1, 2, 2, 3). **Publish** makes them visible to students/parents in one
  action, separate from generation, so admin can review the ranked list
  before releasing it.

**Teacher** (`/teacher/results`)
- Select one of their assigned class's exams, then a subject, then enter
  marks directly in an editable grid — one row per student in their
  section, pre-filled if marks were already entered (safe to revisit and
  correct before the exam is finalized)
- Scoped by the same homeroom model as Module 4: a teacher only sees exams
  for classes they're actually assigned to, and RLS (`teaches_enrollment()`
  from Module 2) blocks writing results for anyone else's class regardless
  of what the UI shows

**Student/Parent** (`/student/results`)
- Expandable list of exams with per-subject marks always visible (raw
  results aren't gated behind publishing — only the aggregated report
  card is)
- Once a report card is published, a **View Report Card** link opens a
  print-friendly page with total, percentage, grade, and class position

## Design choices worth calling out

- **Generate vs. Publish are separate steps.** Generating computes and
  saves the ranked list so admin can review it; publishing is the
  deliberate "make this visible to families" action. Regenerating after a
  correction doesn't accidentally re-notify anyone, since publish is a
  distinct step admin chooses again.
- **Raw marks are visible to students immediately; report cards are not.**
  This follows the RLS design from Module 2 exactly —
  `exam_results` policies let a student read their own scores any time, but
  `report_cards` policies require `published_at is not null`. A student
  can watch their own subject scores show up as the teacher enters them,
  without seeing their class rank before the school is ready to release it.
- **Ties are handled correctly, not glossed over.** Two students with the
  identical percentage both get the same position, and the student after
  them jumps to the position their count implies (position 4 after two
  students tied at 2, not 3) — verified directly, not assumed.

## Verified

- `npm run build` and `npm run lint` — clean, all 28 routes compile
- Seeded three students in one exam — one at 95%, two tied at 80% — and
  confirmed against real data that summing marks across subjects produces
  exactly 190/200 and 160/200
- Extracted the exact ranking algorithm from `generateReportCardsAction`
  and ran it standalone against that data: student A → position 1, both
  tied students → position 2 (not 2 and 3) — confirmed tie-handling matches
  the intended "1, 2, 2, 4" scheme
- Confirmed grade-tier boundaries are correct at the edges: 80.00% → A,
  79.99% → B (the tier below), using the default grading system seeded in
  Module 2's `school_settings`

## What's NOT in this module (coming next)

- Real WhatsApp Business API integration — exam-result publish and payment
  reminders both have `TODO(WhatsApp)` markers waiting for it
- A branded, server-generated report card / voucher PDF (current PDF
  exports are browser print-to-PDF, consistent with Modules 6 and 7)
- School Settings UI (grading system, late fee rules, school info are
  currently only editable via direct database access — a
  `/admin/settings` page to edit `school_settings.grading_system` etc. is
  natural next-module material)
- Announcements module (admin nav has the link; the page itself isn't
  built yet)

---

# Module 9: Announcements & Documents

Closes out two spec features that had nav links pointing at empty pages
since Module 1: announcements and document management.

## What's included

**Storage** (migration `0011_storage_documents.sql`)
- A private `documents` bucket, separate from `payment-screenshots`
- Path convention: `{owner_type}/{owner_id}/{filename}` — `school` for
  school-wide files (policies, forms, notices), or `student`/`teacher` +
  their id for personal records
- RLS: admin full access; a student/teacher can only read documents filed
  under their own id; everyone signed in can read `school/*` files

**Announcements**
- Admin (`/admin/announcements`): post with a type (general/holiday/
  emergency/exam/fee/meeting) and an audience (everyone, teachers,
  students, or admin-only), delete any announcement
- Teacher and student portals each get a read-only feed
  (`/teacher/announcements`, `/student/announcements`) showing only
  announcements targeted at their role or "everyone" — enforced by the
  Module 2 RLS policy (`target_role = 'all' or target_role = current
  role`), not just a client-side filter

**Documents**
- Admin can upload documents against a specific student or teacher
  (embedded as a card on their detail page from Module 4) — covers every
  document type from the spec: birth certificate, B-Form, parent CNIC,
  admission form, transfer certificate, medical record, character
  certificate, passport, student picture, fee receipt, report card
- A dedicated `/admin/documents` page for school-wide files
- Students can view/download their own documents at `/student/documents`
  (read-only — upload stays admin-only, matching the spec's "documents ...
  centrally managed" language)
- Viewing goes through short-lived signed URLs, same pattern as payment
  screenshots in Module 6 — files are never public

## A methodology note worth being upfront about

Every previous module's local-Postgres verification ran as the `postgres`
superuser. That's fine for checking schema, triggers, and computed values —
but Postgres superusers **bypass Row Level Security entirely**, regardless
of what policies exist. So earlier "RLS is enabled" checks confirmed the
policies existed and the migrations applied, but never actually proved a
student couldn't read another student's data.

This module's testing fixed that: I created a proper non-superuser
`authenticated` role (mirroring how Supabase's own connection pooler
works), impersonated two different students by setting
`request.jwt.claims` per session, and confirmed real access control:

- **First attempt, still as `postgres`**: a second student could see the
  first student's document and both announcements — silently wrong,
  because RLS was bypassed without any error or warning
- **Fixed test, as `authenticated`**: the second student correctly saw
  zero documents belonging to the first student, and exactly one
  announcement (the one targeted at students, not the teacher-only one);
  the first student correctly saw their own document

Worth flagging in case you audit the database directly: if you ever query
as a superuser (which `postgres`/service-role connections often are), RLS
won't stop you — that's expected and correct, since service-role access is
supposed to bypass RLS for backend operations. Just don't mistake "I can
see everything as postgres" for "RLS isn't working."

## Verified

- `npm run build` and `npm run lint` — clean, all 32 routes compile
- All 11 migrations (including the new documents storage one) applied
  cleanly to a fresh local Postgres instance
- **RLS actually exercised under impersonation**, not just checked for
  existence — see above
- Documents scoped correctly by owner type/id; announcements scoped
  correctly by target role, both confirmed under real access control

## What's NOT in this module (coming next)

- School Settings UI — `school_settings` (grading system, late fee rules,
  school name/logo/contact info) is still only editable via direct
  database access
- Real WhatsApp broadcast for new announcements (`TODO(WhatsApp)` marker
  in `createAnnouncementAction`)
- Teacher-facing document view (teachers can have documents uploaded by
  admin, but there's no teacher-side "my documents" page yet — the nav
  link and the pattern from `/student/documents` are both there if this
  is wanted next)

---

# Modules 11–14: Closing gaps, polish, docs, and final QA

Four smaller modules, done together: they're about finishing what earlier
modules left open rather than adding new domains.

## Module 11 — Teacher Documents + Global Search

- `/teacher/documents` — teachers can now view their own records (reused
  the same component and RLS pattern as `/student/documents`)
- **Fixed a real bug found while doing this**: the teacher nav's "My
  Classes" link (`/teacher/classes`) had pointed at a page that never got
  built, since Module 1's scaffold. Built it — shows the teacher's
  assigned class(es) and student roster for the current session.
- **Global Search** (⌘K from the admin topbar) — a spec requirement that
  hadn't been implemented: search students (name/admission #), teachers
  (name), vouchers (number), receipts (number), classes (name), and
  parents (phone/CNIC — resolved back to their children, since those
  fields live on the `parents` table, not `students`)

## Module 12 — Loading, error, and empty states

The spec requires loading states, empty states, and user-friendly errors
on every page. Empty states were already built page-by-page as each module
shipped; this module filled in what was structurally missing:

- `loading.tsx` for each portal root (`admin/`, `teacher/`, `student/`) —
  Next.js's App Router convention means one file covers every route
  beneath it that doesn't define something more specific
- `error.tsx` per portal — catches errors *inside* the shell, so a broken
  page doesn't take the sidebar/nav down with it
- Root-level `not-found.tsx` and `error.tsx` for anything outside a portal
  (bad URLs, errors during auth)
- **Rebuilt the teacher and student dashboards**, which had been stuck as
  Module 1/3 placeholder text ("will appear here once modules are built")
  long after those modules actually shipped — they now show real counts
  (assigned students, exams, outstanding balance) and a recent-announcements
  feed

## Module 13 — Documentation

Three docs, matching the spec's "Final Deliverables" list:

- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Supabase project setup,
  applying migrations, enabling `pg_cron`, Storage bucket verification,
  bootstrapping the admin account, Vercel deployment, post-deploy checklist
- [`docs/API.md`](docs/API.md) — every server action, grouped by domain,
  with role requirements and a note on the two things that intentionally
  aren't server actions (the `/auth/callback` route handler, and
  client-side Storage uploads)
- [`docs/FOLDER_STRUCTURE.md`](docs/FOLDER_STRUCTURE.md) — full tree plus
  an "if you're adding X, it goes in Y" table

## Module 14 — Final QA

- Full rebuild + lint: clean, all 34 routes
- Re-ran all 12 migrations end-to-end against a fresh local Postgres —
  zero errors
- Expanded `supabase/seed.sql` with subjects and a sample exam, so a fresh
  local setup has something to test mark entry against immediately, not
  just fee data
- **The most important check**: went back and actually impersonated two
  *different teachers*, each homeroom for a different class, using the
  same non-superuser role technique introduced in Module 9. Confirmed
  under real RLS enforcement (not code review) that Teacher A could
  successfully write exam marks for their own class's student, and was
  correctly **blocked by RLS** when attempting to write marks for Teacher
  B's class — the exact scenario `teaches_enrollment()` was written to
  prevent back in Module 2, now actually exercised end-to-end rather than
  just present in the code

## What's still open (unchanged from Module 10, still honest about it)

- Real WhatsApp Business API integration
- Server-generated branded PDFs (current exports are browser print-to-PDF)
- WhatsApp message template editor
- Backup configuration (Supabase project-level setting, not app-level)

---

# Module 10: School Settings

`/admin/settings` — the last piece flagged as "database-only" in every
prior module's notes now has a real UI, and everything it edits connects
directly to automation that's been running since Module 2.

## What's included

**General** — school name, address, phone, email, website, and logo. The
logo goes in a new public `branding` bucket (migration
`0012_storage_branding.sql`) — unlike payment screenshots and documents,
this one is deliberately public-read, since the logo needs to render
unauthenticated on the login page and on printed receipts/report cards.
Everything else stays private.

**Grading System** — a dynamic list of grade/minimum-percentage tiers
(add, edit, remove rows). This is the exact same
`school_settings.grading_system` that `generateReportCardsAction` from
Module 8 reads when assigning grades — change it here and the next report
card generation uses the new tiers. Guards against a real footgun: two
tiers with the same minimum percentage would make grade assignment
ambiguous, so the action rejects duplicate thresholds before saving.

**Late Fee Rules** — grace period (days), fee type (flat/percentage), and
amount. This is exactly what `apply_late_fees()` — the Module 2 function
that's been scheduled via `pg_cron` since the very first migration — reads
every time it runs. Before this module, that value could only be changed
by hand-editing JSON in the database; now it's a form.

**Academic Sessions** — create a new session (e.g. "2027-2028") and switch
which one is "current" with one click. Creating a session doesn't
automatically make it current — that's a deliberate second step, since
classes/enrollments/vouchers for a brand-new session need to exist before
anyone should be operating in it day-to-day. Setting a session current
relies on the Module 2 `trg_single_current_session` trigger to clear the
flag from whichever session was current before — the action only ever
writes one row.

## Verified

- `npm run build` and `npm run lint` — clean, all 30 routes compile
- All 12 migrations (including the new public branding bucket) applied
  cleanly to a fresh local Postgres instance
- **Actually closed the loop, not just saved a form**: updated the late fee
  rules through the same JSONB shape `updateLateFeeRulesAction` writes
  (grace period 5→3 days, amount 0→250), then seeded a voucher overdue by
  5 days and ran `apply_late_fees()` directly — confirmed it picked up the
  *new* Rs. 250 amount and 3-day grace period immediately, with no
  redeploy or cache to bust, because it was always reading live from
  `school_settings`

## What's NOT in this module (coming next)

- Backup settings (the spec mentions this; it depends on Supabase project-
  level configuration, not something this app's UI controls)
- WhatsApp template editor (the `school_settings.whatsapp_templates` jsonb
  column exists but has no UI yet — makes more sense to build once the
  real WhatsApp Business API integration exists, so the templates being
  edited actually do something)
- Teacher document view, real WhatsApp broadcasts — carried over from
  Module 9, still open

