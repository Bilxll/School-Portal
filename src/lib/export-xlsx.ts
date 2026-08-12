"use client"

// Client-side .xlsx export using SheetJS — no server round trip needed,
// works entirely in the browser from whatever rows are already on screen.
export function exportRowsToXlsx(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return

  import("xlsx").then((XLSX) => {
    const worksheet = XLSX.utils.json_to_sheet(rows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report")
    XLSX.writeFile(workbook, `${filename}.xlsx`)
  })
}
