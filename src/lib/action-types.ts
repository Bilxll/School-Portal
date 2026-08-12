export interface FormActionResult {
  error: string | null
  success: boolean
  fieldErrors?: Record<string, string[]>
}
