# API Documentation

This app doesn't expose a conventional REST/GraphQL API — it's built with
Next.js **Server Actions**, which are the actual API surface: typed
functions that run only on the server, callable directly from React
components (form `action={fn}`, or called like a normal async function
from a Client Component). There's no separate API layer to keep in sync.

Every action lives under `src/app/actions/`, one file per domain. This
document is a reference for what's available, grouped the same way.

**Auth model for every action**: nothing here is reachable by an
unauthenticated request. Actions call `requireRole(role)` (redirects to
`/login` if the caller isn't signed in as that role) or check the session
via `getCurrentUser()`. Underneath that, every table has **Row Level
Security** — even if an action's own role check had a bug, Postgres itself
would still refuse to return or modify rows the caller isn't allowed to
touch. See `README.md` → Module 2 for the RLS policy summary, and Module 9
for how that's actually been verified (not just assumed).

**Return shape convention**: mutations that come from a `<form action=...>`
return `FormActionResult`:
```ts
{ error: string | null; success: boolean; fieldErrors?: Record<string, string[]> }
```
Mutations called directly from a Client Component's own event handler
(not a form) return the same shape, just invoked with `await` instead of
via `useActionState`.

---

## `students.ts` — Student records

| Function | Role | Description |
|---|---|---|
| `listStudents({ search?, status?, page?, pageSize? })` | admin | Paginated/searchable/filterable student list, with current class/section/parent name resolved |
| `getStudent(id)` | admin | Full student record incl. parent and enrollment history |
| `createStudentAction(formData)` | admin | Creates a student (and a new or linked-existing parent) + enrolls them for the current session in one call |
| `updateStudentAction(formData)` | admin | Updates name/dob/gender/status — never touches enrollment |
| `searchParents(query)` | admin | Typeahead for linking a sibling to an existing parent record |

## `teachers.ts` — Teacher records

| Function | Role | Description |
|---|---|---|
| `listTeachers({ search?, status?, page?, pageSize? })` | admin | Paginated teacher list with current-session class assignments |
| `getTeacher(id)` | admin | Full teacher record incl. assignment history |
| `createTeacherAction(formData)` | admin | Creates a teacher record (login is provisioned separately, see `users.ts`) |
| `updateTeacherAction(formData)` | admin | Updates teacher fields |
| `assignTeacherToClassAction({ teacherId, classId, sectionId, sessionId })` | admin | Homeroom assignment — fails with a clear error if that class/section already has a teacher this session |
| `removeTeacherAssignmentAction(assignmentId)` | admin | Unassigns |
| `getMyClasses()` | teacher | The calling teacher's own assigned class(es) + roster, current session only |

## `classes.ts` — Classes, sections, sessions

| Function | Role | Description |
|---|---|---|
| `listSessions()` | admin | All academic sessions |
| `listClassesWithSections(sessionId?)` | admin | Classes + nested sections, defaults to current session |
| `createClassAction(formData)` | admin | |
| `createSectionAction(formData)` | admin | |
| `archiveClassAction(classId)` | admin | Soft-archive, doesn't delete |

## `users.ts` — Account provisioning (Module 3)

| Function | Role | Description |
|---|---|---|
| `createTeacherAccountAction({ teacherId, email, password })` | admin | Creates a Supabase Auth login via the **service-role client** and links it to an existing teacher record. Rolls back the auth account if the link fails. |
| `createStudentAccountAction({ studentId, email, password })` | admin | Same, for students/parents |
| `setAccountActiveAction({ userId, isActive })` | admin | Deactivates/reactivates a login without deleting history — also bans/unbans the underlying Supabase Auth account |

## `fees.ts` — Fee structures, vouchers, discounts, installments (Module 5)

| Function | Role | Description |
|---|---|---|
| `listFeeStructures(sessionId?)` | admin | |
| `upsertFeeStructureAction(formData)` | admin | Per class/session/effective-date |
| `generateVouchersAction(formData)` | admin | Bulk-generates vouchers for every active student in a class (optionally one section); carries forward each student's ledger balance; skips students who already have a voucher for that month rather than duplicating |
| `listVouchers({ search?, status?, page?, pageSize? })` | admin | |
| `getVoucher(id)` | admin | Full breakdown incl. discounts and installment plan |
| `applyDiscountAction(formData)` | admin | Fixed or percentage; updates the voucher total and logs a ledger entry |
| `createInstallmentPlanAction(formData)` | admin | Splits a voucher's total into 2–12 installments |
| `markInstallmentPaidAction(installmentId, voucherId)` | admin | Manual for now — see README Module 5 limitations |
| `cancelVoucherAction(voucherId)` | admin | Soft-cancel |

## `payments.ts` — Payment submission & verification (Module 6)

| Function | Role | Description |
|---|---|---|
| `listMyVouchers()` | student | The caller's own vouchers + latest payment status |
| `submitPaymentScreenshotAction(formData)` | student | Records payment proof metadata (the file itself is uploaded client-side directly to Storage first — see `src/components/student/upload-payment-dialog.tsx`); flips the voucher to `pending_verification` |
| `getSignedScreenshotUrl(path)` | admin, student | Short-lived (10 min) signed URL to view a private screenshot |
| `listPendingPayments()` | admin | The verification queue |
| `approvePaymentAction(paymentId)` | admin | Flips status to `approved` — the DB trigger (`handle_payment_review()`, Module 2) does everything else: generates the receipt, marks the voucher paid, logs the ledger entry |
| `rejectPaymentAction(formData)` | admin | Requires a reason; returns the voucher to `unpaid` |
| `getReceiptForVoucher(voucherId)` | admin, student (own) | For the `/receipts/[voucherId]` page |

## `finance.ts` — Dashboard & reports (Module 7)

| Function | Role | Description |
|---|---|---|
| `getFinanceSummary()` | admin | Today/this-month revenue, outstanding, pending verifications, discounts, late fees |
| `getRevenueSeries(monthsBack = 6)` | admin | Monthly revenue for the trend chart |
| `getRevenueByClass()` | admin | Current month, by class |
| `getPaymentStatusCounts()` | admin | Voucher status breakdown |
| `getOutstandingReport()` | admin | Every unpaid/overdue/pending voucher with computed days-late |
| `getDefaulterReport()` | admin | The same, bucketed into 1–7 / 8–30 / 30+ days late |
| `getCollectionsReport(startDate, endDate)` | admin | Receipts in a date range |
| `getDiscountsReport(startDate, endDate)` | admin | Discounts applied in a date range |
| `getInstallmentsReport()` | admin | Every installment plan with paid-count progress |
| `getStudentLedgerReport(studentId)` | admin | Full ledger for one student |
| `searchStudentsForLedger(query)` | admin | Typeahead for the ledger report |

## `academics.ts` — Exams, marks, report cards (Module 8)

| Function | Role | Description |
|---|---|---|
| `listExams()` | admin | With results-entered/generated/published status |
| `createExamAction(formData)` | admin | |
| `getExam(examId)` | admin, teacher | |
| `generateReportCardsAction(examId)` | admin | Aggregates every subject's marks per student, computes percentage/grade against `school_settings.grading_system`, ranks within the class (ties share a position) |
| `publishReportCardsAction(examId)` | admin | Separate deliberate step from generation — makes report cards visible to students |
| `listReportCards(examId)` | admin | Ranked list for review |
| `getExamsForTeacher()` | teacher | Exams for the teacher's own assigned class(es) only |
| `getMarksEntryData(examId, subjectId)` | teacher | Subjects for the exam's class + the teacher's own section roster + any marks already entered |
| `saveMarksAction({ examId, subjectId, totalMarks, rows })` | teacher | Upserts marks; also enforced by RLS's `teaches_enrollment()` check, so this can't write results for a class the teacher doesn't own even if called directly |
| `getMyExams()` | student | Exams the student has results for, with `has_report_card` flag |
| `getMyExamResults(examId)` | student | Raw per-subject marks — visible immediately, not gated behind publish |
| `getMyReportCard(examId)` | student | Only returns a row if `published_at is not null` |

## `announcements.ts` — Module 9

| Function | Role | Description |
|---|---|---|
| `listAnnouncements()` | admin | All announcements |
| `listMyAnnouncements()` | any signed-in role | Announcements targeted at the caller's role or "all" — RLS-enforced, not just filtered client-side |
| `createAnnouncementAction(formData)` | admin | |
| `deleteAnnouncementAction(id)` | admin | |

## `documents.ts` — Module 9

| Function | Role | Description |
|---|---|---|
| `listDocuments(ownerType, ownerId)` | admin | Documents for a specific student/teacher/school |
| `listMyDocuments()` | student, teacher | The caller's own documents |
| `recordDocumentAction(formData)` | admin | Records metadata after a client-side Storage upload |
| `deleteDocumentAction(id)` | admin | Deletes both the DB row and the Storage object |
| `getSignedDocumentUrl(path)` | admin, student, teacher (own) | Short-lived signed URL |

## `settings.ts` — School settings (Module 10)

| Function | Role | Description |
|---|---|---|
| `getSchoolSettings()` | any signed-in role | School name, contact info, logo, grading system, late fee rules |
| `updateGeneralSettingsAction(formData)` | admin | |
| `updateGradingSystemAction({ tiers })` | admin | Rejects duplicate percentage thresholds before saving (would make grade assignment ambiguous) |
| `updateLateFeeRulesAction(formData)` | admin | Read directly by the Module 2 `apply_late_fees()` cron function — no redeploy needed for changes to take effect |
| `createSessionAction(formData)` | admin | Doesn't auto-activate the new session |
| `setCurrentSessionAction(sessionId)` | admin | Relies on the Module 2 `trg_single_current_session` trigger to clear the previous current session |

## `search.ts` — Global search (Module 11)

| Function | Role | Description |
|---|---|---|
| `globalSearch(query)` | admin | Searches students (name/admission #), teachers (name), vouchers (number), receipts (number), classes (name), and parents (phone/CNIC, resolved back to their children) |

## `auth.ts` — Session & password management (Module 3)

| Function | Description |
|---|---|
| `signOutAction()` | Signs out and redirects to `/login` |
| `requestPasswordResetAction(formData)` | Sends a reset email via Supabase Auth |
| `updatePasswordAction(formData)` | Updates the password for the currently-authenticated session (called from the link in the reset email) |

---

## The one real HTTP route: `/auth/callback`

`src/app/auth/callback/route.ts` is a standard Next.js Route Handler (not
a Server Action) because Supabase Auth's email links (password reset,
invite) redirect the browser here with a `?code=`, which needs to be
exchanged for a session via a `GET` request — that's a job for a route
handler, not a server action (which can only be invoked from within the
app, not from an external email link).

## Client-side Supabase calls (not server actions)

A few things intentionally bypass server actions and call the Supabase
client directly from the browser, because they need the browser's own
context:

- **File uploads** (`upload-payment-dialog.tsx`,
  `document-manager.tsx`, `general-settings-form.tsx`) — upload straight
  to Storage from the browser, then call a server action with just the
  resulting path to record the metadata. This avoids routing file bytes
  through a server action (which would work, but wastes a round trip).
- **Sign-in** (`login-form.tsx`) — `supabase.auth.signInWithPassword()`
  runs client-side so the resulting session cookie is set correctly by
  the browser client, then redirects into the app.
