"use client"

import { FileSpreadsheet, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { exportRowsToXlsx } from "@/lib/export-xlsx"

export function ReportExportButtons<T extends object>({
  filename,
  rows,
}: {
  filename: string
  rows: T[]
}) {
  return (
    <div className="flex gap-2 print:hidden">
      <Button variant="outline" size="sm" onClick={() => exportRowsToXlsx(filename, rows as Record<string, unknown>[])} disabled={rows.length === 0}>
        <FileSpreadsheet /> Export Excel
      </Button>
      <Button variant="outline" size="sm" onClick={() => window.print()} disabled={rows.length === 0}>
        <Printer /> Export PDF
      </Button>
    </div>
  )
}
