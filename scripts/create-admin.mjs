#!/usr/bin/env node
/**
 * Bootstraps the school's single admin account.
 *
 * The spec calls for exactly ONE admin account, created once during setup —
 * not through the app UI (there's no public sign-up flow by design). Run
 * this script directly against your Supabase project using the service
 * role key.
 *
 * Usage:
 *   node scripts/create-admin.mjs admin@yourschool.com "a-strong-password"
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to be set
 * (e.g. via `.env.local`, loaded with `node --env-file=.env.local`).
 */
import { createClient } from "@supabase/supabase-js"

const [, , email, password] = process.argv

if (!email || !password) {
  console.error("Usage: node scripts/create-admin.mjs <email> <password>")
  process.exit(1)
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n" +
      "Run with: node --env-file=.env.local scripts/create-admin.mjs <email> <password>"
  )
  process.exit(1)
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// Guard against accidentally creating a second admin.
const { data: existingAdmins, error: checkError } = await supabase
  .from("users")
  .select("id, email")
  .eq("role", "admin")

if (checkError) {
  console.error("Could not check for an existing admin:", checkError.message)
  process.exit(1)
}

if (existingAdmins && existingAdmins.length > 0) {
  console.error(
    `An admin account already exists (${existingAdmins[0].email}). This project only supports one admin.`
  )
  process.exit(1)
}

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { role: "admin" },
})

if (error) {
  console.error("Failed to create admin account:", error.message)
  process.exit(1)
}

console.log(`Admin account created for ${data.user.email} (id: ${data.user.id})`)
