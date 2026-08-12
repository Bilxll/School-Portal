"use server"

import { createClient } from "@/lib/supabase/server"
import { requireRole } from "@/lib/auth/get-current-user"

export interface SearchResult {
  category: "Student" | "Teacher" | "Voucher" | "Receipt" | "Class"
  id: string
  title: string
  subtitle: string
  href: string
}

// Single global search across the entities the spec calls out: student
// name/admission number/phone/CNIC, class, voucher, receipt, teacher.
// Phone/CNIC live on the parents table, so student search joins through it.
export async function globalSearch(query: string): Promise<SearchResult[]> {
  await requireRole("admin")
  if (!query || query.trim().length < 2) return []

  const supabase = await createClient()
  const q = query.trim()
  const results: SearchResult[] = []

  const [students, teachers, vouchers, receipts, classes, parentMatches] = await Promise.all([
    supabase
      .from("students")
      .select("id, full_name, admission_number")
      .or(`full_name.ilike.%${q}%,admission_number.ilike.%${q}%`)
      .limit(5),
    supabase.from("teachers").select("id, full_name, phone").ilike("full_name", `%${q}%`).limit(5),
    supabase.from("fee_vouchers").select("id, voucher_number, total_amount").ilike("voucher_number", `%${q}%`).limit(5),
    supabase.from("receipts").select("id, receipt_number, voucher_id, amount").ilike("receipt_number", `%${q}%`).limit(5),
    supabase.from("classes").select("id, name").ilike("name", `%${q}%`).limit(5),
    // Phone/CNIC live on parents, not students — search that table
    // directly, then pull the matching students via parent_id.
    supabase
      .from("parents")
      .select(
        "id, father_cnic, mother_cnic, father_whatsapp, mother_whatsapp, students(id, full_name, admission_number)"
      )
      .or(
        `father_cnic.ilike.%${q}%,mother_cnic.ilike.%${q}%,father_whatsapp.ilike.%${q}%,mother_whatsapp.ilike.%${q}%`
      )
      .limit(5) as unknown as Promise<{
        data: Array<{ students: Array<{ id: string; full_name: string; admission_number: string }> | null }> | null
      }>,
  ])

  const seenStudentIds = new Set<string>()

  for (const s of students.data ?? []) {
    seenStudentIds.add(s.id)
    results.push({
      category: "Student",
      id: s.id,
      title: s.full_name,
      subtitle: `Admission # ${s.admission_number}`,
      href: `/admin/students/${s.id}`,
    })
  }
  for (const p of parentMatches.data ?? []) {
    for (const s of p.students ?? []) {
      if (seenStudentIds.has(s.id)) continue
      seenStudentIds.add(s.id)
      results.push({
        category: "Student",
        id: s.id,
        title: s.full_name,
        subtitle: `Admission # ${s.admission_number} (matched via parent contact)`,
        href: `/admin/students/${s.id}`,
      })
    }
  }
  for (const t of teachers.data ?? []) {
    results.push({
      category: "Teacher",
      id: t.id,
      title: t.full_name,
      subtitle: t.phone ?? "No phone on file",
      href: `/admin/teachers/${t.id}`,
    })
  }
  for (const v of vouchers.data ?? []) {
    results.push({
      category: "Voucher",
      id: v.id,
      title: v.voucher_number,
      subtitle: `Rs. ${v.total_amount.toLocaleString()}`,
      href: `/admin/fees/vouchers/${v.id}`,
    })
  }
  for (const r of receipts.data ?? []) {
    results.push({
      category: "Receipt",
      id: r.id,
      title: r.receipt_number,
      subtitle: `Rs. ${r.amount.toLocaleString()}`,
      href: `/admin/fees/vouchers/${r.voucher_id}`,
    })
  }
  for (const c of classes.data ?? []) {
    results.push({
      category: "Class",
      id: c.id,
      title: c.name,
      subtitle: "Class",
      href: `/admin/classes`,
    })
  }

  return results
}
