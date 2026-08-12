import "server-only"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"

// Service-role client. NEVER import this into client components — it
// bypasses RLS entirely. Only use it in server actions / route handlers
// that perform admin-only operations (creating teacher/student auth
// accounts, etc.), and always gate the caller with requireRole("admin")
// first.
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
