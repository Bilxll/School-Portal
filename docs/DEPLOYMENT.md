# Deployment Guide

This covers taking the project from this repo to a live, production
Supabase project + Vercel deployment. Follow it in order — each step
depends on the one before it.

## 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com) → New Project.
2. Choose a region close to the school (lower latency for admin/teacher
   dashboards and student portal alike).
3. Save the generated database password somewhere safe — you won't need it
   directly (the app uses the anon/service-role keys, not a raw Postgres
   connection string), but you'll want it if you ever need `psql` access.
4. Once the project is provisioned, go to **Project Settings → API** and
   copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (server-only —
     never expose this to the client, never commit it)

## 2. Apply the database schema

**Option A — Supabase CLI (recommended)**
```bash
npm install -g supabase
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```
This applies every file in `supabase/migrations/` in order (`0001` →
`0012`).

**Option B — SQL Editor**
Open **SQL Editor** in the Supabase dashboard and run each file from
`supabase/migrations/` in numeric order, one at a time. Confirm each
succeeds before running the next — later migrations depend on earlier ones
(e.g. RLS policies in `0007` reference tables created in `0002`–`0006`).

**Verify it worked**: Table Editor should show 27 tables, and
**Database → Policies** should show every table with RLS enabled and at
least one policy.

## 3. Enable pg_cron (for automatic late fees)

`0008_functions_automation.sql` schedules `apply_late_fees()` to run daily
via `pg_cron`. On Supabase, `pg_cron` needs to be enabled first:

1. **Database → Extensions** → search `pg_cron` → Enable.
2. Re-run `0008_functions_automation.sql` if you enabled `pg_cron` *after*
   first applying migrations (the file checks `pg_extension` before
   scheduling, so it silently skips if `pg_cron` wasn't available yet —
   re-running it after enabling the extension will pick it up).
3. Verify the schedule exists: `select * from cron.job;` should show
   `apply-late-fees-daily` running at `0 2 * * *` (02:00 UTC daily).

## 4. Storage buckets

The migrations create three buckets automatically
(`payment-screenshots`, `documents`, `branding`) with their RLS policies.
Confirm in **Storage** that all three exist. `branding` should show as
**Public**; the other two should not.

## 5. Create the admin account

There's no sign-up page by design — the admin account is bootstrapped
once, outside the app:

```bash
# from the project root, with .env.local filled in
node --env-file=.env.local scripts/create-admin.mjs admin@yourschool.com "a-strong-password"
```

This calls `supabase.auth.admin.createUser()` with the service-role key.
The database trigger from `0009_single_admin_constraint.sql` will refuse
to create a second admin, so run this exactly once.

## 6. (Optional) Seed sample data

For a demo/staging environment, `supabase/seed.sql` has realistic sample
data (a session, classes, a parent with two sibling students, a fee
voucher, an announcement). Apply it after the admin account exists:

```bash
supabase db execute -f supabase/seed.sql
```

Don't run this against a real production database with real students.

## 7. Deploy to Vercel

1. Push this repo to GitHub/GitLab/Bitbucket.
2. In [vercel.com](https://vercel.com) → New Project → import the repo.
3. Framework preset should auto-detect **Next.js** — leave build settings
   default.
4. Add environment variables (**Project Settings → Environment
   Variables**), same names as `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` — set this to your actual Vercel URL (or custom
     domain) once you know it; it's used to build the password-reset email
     redirect link in `requestPasswordResetAction`
   - WhatsApp Business API variables, once that integration is built
5. Deploy.

## 8. Point Supabase Auth email redirects at your real domain

**Authentication → URL Configuration** in the Supabase dashboard:
- **Site URL**: your production URL (e.g. `https://portal.yourschool.com`)
- **Redirect URLs**: add `https://portal.yourschool.com/auth/callback`

Without this, password-reset emails will link back to `localhost` instead
of your live site.

## 9. Custom domain (optional)

Add your domain in Vercel (**Project Settings → Domains**), then update
`NEXT_PUBLIC_APP_URL` and the Supabase redirect URLs above to match.

## 10. Post-deploy checklist

- [ ] Admin can log in at `/login/admin`
- [ ] Admin can create a teacher and student account
      (`/admin/teachers/[id]`, `/admin/students/[id]` → Create Login)
- [ ] Teacher can log in and see their assigned class (once admin assigns
      one via the teacher's detail page)
- [ ] Student can log in and see their fee vouchers (once admin generates
      one via `/admin/fees`)
- [ ] Uploading a payment screenshot and approving it produces a receipt
      (tests the Storage + trigger chain end to end)
- [ ] `select * from cron.job;` shows the late-fee job scheduled

## Ongoing maintenance

- **New migrations**: add them as `00XX_description.sql` in
  `supabase/migrations/`, apply via `supabase db push`. Never edit an
  already-applied migration file — add a new one instead, the same way
  you would with any other migration-based schema.
- **Regenerate types after schema changes**:
  ```bash
  npx supabase gen types typescript --project-id <id> > src/types/database.ts
  ```
  (See `README.md` for why the current `database.ts` is hand-written and
  what to watch for when replacing it.)
- **Backups**: Supabase Pro+ plans include automatic daily backups with
  point-in-time recovery. This isn't something the app configures — it's a
  project-level setting in the Supabase dashboard (**Database → Backups**).
