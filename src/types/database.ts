// Hand-written to match supabase/migrations/*.sql exactly. Once you have a
// live Supabase project with these migrations applied, you can replace this
// file with the CLI-generated version for perfect drift protection:
//   npx supabase gen types typescript --project-id <id> > src/types/database.ts
// The shape below follows that same generated format so either works as a
// drop-in for the rest of the app.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Row<T> = T
type InsertOf<T, Optional extends keyof T> = Omit<T, Optional> & Partial<Pick<T, Optional>>
type UpdateOf<T> = Partial<T>

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export type UserRole = "admin" | "teacher" | "student"
export type StudentStatus = "active" | "graduated" | "left"
export type Gender = "male" | "female" | "other"
export type TeacherStatus = "active" | "inactive"
export type PromotionStatus = "active" | "promoted" | "retained" | "transferred_out" | "graduated"
export type VoucherStatus = "unpaid" | "pending_verification" | "paid" | "overdue" | "cancelled"
export type DiscountType = "percentage" | "fixed"
export type InstallmentPlanStatus = "pending_approval" | "approved" | "rejected" | "completed"
export type InstallmentStatus = "pending" | "paid" | "overdue"
export type PaymentStatus = "pending" | "approved" | "rejected"
export type LedgerEntryType = "charge" | "payment" | "discount" | "late_fee" | "adjustment"
export type AnnouncementType = "general" | "holiday" | "emergency" | "exam" | "fee" | "meeting"
export type TargetRole = "all" | "admin" | "teacher" | "student"
export type DocumentOwnerType = "student" | "teacher" | "school"
export type DocumentType =
  | "birth_certificate" | "b_form" | "parent_cnic" | "admission_form"
  | "transfer_certificate" | "medical_record" | "character_certificate"
  | "passport" | "student_picture" | "fee_receipt" | "report_card" | "other"
export type WhatsappRecipientType = "mother" | "father"
export type WhatsappStatus = "queued" | "sent" | "failed" | "delivered" | "read"

// ---------------------------------------------------------------------------
// Table row shapes
// ---------------------------------------------------------------------------
export type UsersRow = {
  id: string
  role: UserRole
  email: string
  phone: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type SchoolSettingsRow = {
  id: string
  school_name: string
  logo_url: string | null
  address: string | null
  phone: string | null
  email: string | null
  website: string | null
  late_fee_rules: Json
  grading_system: Json
  whatsapp_templates: Json
  created_at: string
  updated_at: string
}

export type AcademicSessionsRow = {
  id: string
  name: string
  start_date: string
  end_date: string
  is_current: boolean
  created_at: string
}

export type ParentsRow = {
  id: string
  father_name: string | null
  father_whatsapp: string | null
  father_cnic: string | null
  mother_name: string | null
  mother_whatsapp: string | null
  mother_cnic: string | null
  address: string | null
  created_at: string
  updated_at: string
}

export type StudentsRow = {
  id: string
  user_id: string | null
  admission_number: string
  full_name: string
  dob: string | null
  gender: Gender | null
  photo_url: string | null
  parent_id: string
  admission_date: string
  status: StudentStatus
  created_at: string
  updated_at: string
}

export type TeachersRow = {
  id: string
  user_id: string | null
  full_name: string
  phone: string | null
  whatsapp: string | null
  photo_url: string | null
  qualification: string | null
  joining_date: string
  status: TeacherStatus
  created_at: string
  updated_at: string
}

export type ClassesRow = {
  id: string
  name: string
  session_id: string
  is_archived: boolean
  created_at: string
}

export type SectionsRow = {
  id: string
  class_id: string
  name: string
  created_at: string
}

export type SubjectsRow = {
  id: string
  class_id: string
  name: string
  created_at: string
}

export type StudentEnrollmentsRow = {
  id: string
  student_id: string
  session_id: string
  class_id: string
  section_id: string
  roll_number: string | null
  enrollment_date: string
  promotion_status: PromotionStatus
  created_at: string
  updated_at: string
}

export type TeacherClassAssignmentsRow = {
  id: string
  teacher_id: string
  class_id: string
  section_id: string
  session_id: string
  created_at: string
}

export type FeeStructuresRow = {
  id: string
  class_id: string
  session_id: string
  tuition_fee: number
  transport_fee: number
  other_charges: Json
  effective_from: string
  created_at: string
}

export type FeeVouchersRow = {
  id: string
  voucher_number: string
  enrollment_id: string
  month: string
  issue_date: string
  due_date: string
  tuition_fee: number
  transport_fee: number
  other_charges: number
  discount_amount: number
  previous_balance: number
  late_fee: number
  total_amount: number
  status: VoucherStatus
  pdf_url: string | null
  created_at: string
  updated_at: string
}

export type DiscountsRow = {
  id: string
  voucher_id: string
  type: DiscountType
  value: number
  reason: string | null
  applied_by: string | null
  created_at: string
}

export type InstallmentPlansRow = {
  id: string
  voucher_id: string
  total_amount: number
  number_of_installments: number
  status: InstallmentPlanStatus
  created_at: string
  updated_at: string
}

export type InstallmentsRow = {
  id: string
  plan_id: string
  amount: number
  due_date: string
  status: InstallmentStatus
  paid_at: string | null
  created_at: string
}

export type PaymentScreenshotsRow = {
  id: string
  voucher_id: string
  screenshot_url: string
  transaction_id: string | null
  bank_name: string | null
  payment_date: string
  notes: string | null
  status: PaymentStatus
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
}

export type ReceiptsRow = {
  id: string
  receipt_number: string
  voucher_id: string
  payment_id: string
  amount: number
  issue_date: string
  pdf_url: string | null
  created_at: string
}

export type StudentLedgerRow = {
  id: string
  student_id: string
  entry_type: LedgerEntryType
  amount: number
  balance_after: number
  reference_id: string | null
  reference_type: string | null
  created_at: string
}

export type ExamsRow = {
  id: string
  name: string
  session_id: string
  class_id: string
  start_date: string
  end_date: string
  created_at: string
}

export type ExamResultsRow = {
  id: string
  exam_id: string
  enrollment_id: string
  subject_id: string
  marks_obtained: number
  total_marks: number
  teacher_id: string | null
  created_at: string
  updated_at: string
}

export type ReportCardsRow = {
  id: string
  enrollment_id: string
  exam_id: string
  total: number
  percentage: number
  grade: string
  position: number | null
  pdf_url: string | null
  published_at: string | null
  created_at: string
}

export type AnnouncementsRow = {
  id: string
  title: string
  body: string
  type: AnnouncementType
  target_role: TargetRole
  created_by: string | null
  created_at: string
}

export type DocumentsRow = {
  id: string
  owner_type: DocumentOwnerType
  owner_id: string | null
  doc_type: DocumentType
  file_url: string
  uploaded_by: string | null
  uploaded_at: string
}

export type NotificationsRow = {
  id: string
  user_id: string
  type: string
  message: string
  is_read: boolean
  created_at: string
}

export type WhatsappLogsRow = {
  id: string
  recipient_number: string
  recipient_type: WhatsappRecipientType
  message_type: string
  status: WhatsappStatus
  sent_at: string | null
  related_id: string | null
  created_at: string
}

export type AuditLogsRow = {
  id: string
  user_id: string | null
  action: string
  table_name: string | null
  record_id: string | null
  old_data: Json | null
  new_data: Json | null
  created_at: string
}

// ---------------------------------------------------------------------------
// Database shape consumed by @supabase/ssr / @supabase/supabase-js generics
// ---------------------------------------------------------------------------
type Table<R, Optional extends keyof R> = {
  Row: Row<R>
  Insert: InsertOf<R, Optional>
  Update: UpdateOf<R>
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      users: Table<UsersRow, "phone" | "is_active" | "created_at" | "updated_at">
      school_settings: Table<SchoolSettingsRow, "id" | "school_name" | "logo_url" | "address" | "phone" | "email" | "website" | "late_fee_rules" | "grading_system" | "whatsapp_templates" | "created_at" | "updated_at">
      academic_sessions: Table<AcademicSessionsRow, "id" | "is_current" | "created_at">
      parents: Table<ParentsRow, "id" | "father_name" | "father_whatsapp" | "father_cnic" | "mother_name" | "mother_whatsapp" | "mother_cnic" | "address" | "created_at" | "updated_at">
      students: Table<StudentsRow, "id" | "user_id" | "dob" | "gender" | "photo_url" | "admission_date" | "status" | "created_at" | "updated_at">
      teachers: Table<TeachersRow, "id" | "user_id" | "phone" | "whatsapp" | "photo_url" | "qualification" | "joining_date" | "status" | "created_at" | "updated_at">
      classes: Table<ClassesRow, "id" | "is_archived" | "created_at">
      sections: Table<SectionsRow, "id" | "created_at">
      subjects: Table<SubjectsRow, "id" | "created_at">
      student_enrollments: Table<StudentEnrollmentsRow, "id" | "roll_number" | "enrollment_date" | "promotion_status" | "created_at" | "updated_at">
      teacher_class_assignments: Table<TeacherClassAssignmentsRow, "id" | "created_at">
      fee_structures: Table<FeeStructuresRow, "id" | "other_charges" | "effective_from" | "created_at">
      fee_vouchers: Table<FeeVouchersRow, "id" | "voucher_number" | "issue_date" | "tuition_fee" | "transport_fee" | "other_charges" | "discount_amount" | "previous_balance" | "late_fee" | "total_amount" | "status" | "pdf_url" | "created_at" | "updated_at">
      discounts: Table<DiscountsRow, "id" | "reason" | "applied_by" | "created_at">
      installment_plans: Table<InstallmentPlansRow, "id" | "status" | "created_at" | "updated_at">
      installments: Table<InstallmentsRow, "id" | "status" | "paid_at" | "created_at">
      payment_screenshots: Table<PaymentScreenshotsRow, "id" | "transaction_id" | "bank_name" | "payment_date" | "notes" | "status" | "reviewed_by" | "reviewed_at" | "created_at">
      receipts: Table<ReceiptsRow, "id" | "receipt_number" | "issue_date" | "pdf_url" | "created_at">
      student_ledger: Table<StudentLedgerRow, "id" | "reference_id" | "reference_type" | "created_at">
      exams: Table<ExamsRow, "id" | "created_at">
      exam_results: Table<ExamResultsRow, "id" | "teacher_id" | "created_at" | "updated_at">
      report_cards: Table<ReportCardsRow, "id" | "position" | "pdf_url" | "published_at" | "created_at">
      announcements: Table<AnnouncementsRow, "id" | "type" | "target_role" | "created_by" | "created_at">
      documents: Table<DocumentsRow, "id" | "owner_id" | "uploaded_by" | "uploaded_at">
      notifications: Table<NotificationsRow, "id" | "is_read" | "created_at">
      whatsapp_logs: Table<WhatsappLogsRow, "id" | "status" | "sent_at" | "related_id" | "created_at">
      audit_logs: Table<AuditLogsRow, "id" | "user_id" | "table_name" | "record_id" | "old_data" | "new_data" | "created_at">
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      user_role: UserRole
      student_status: StudentStatus
      gender: Gender
      teacher_status: TeacherStatus
      promotion_status: PromotionStatus
      voucher_status: VoucherStatus
      discount_type: DiscountType
      installment_plan_status: InstallmentPlanStatus
      installment_status: InstallmentStatus
      payment_status: PaymentStatus
      ledger_entry_type: LedgerEntryType
      announcement_type: AnnouncementType
      target_role: TargetRole
      document_owner_type: DocumentOwnerType
      document_type: DocumentType
      whatsapp_recipient_type: WhatsappRecipientType
      whatsapp_status: WhatsappStatus
    }
  }
}
