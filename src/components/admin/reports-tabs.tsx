"use client"

import * as React from "react"
import { AlertTriangle, Search } from "lucide-react"
import { toast } from "sonner"

import {
  getOutstandingReport, getDefaulterReport, getCollectionsReport,
  getDiscountsReport, getInstallmentsReport, getStudentLedgerReport,
  searchStudentsForLedger,
} from "@/app/actions/finance"
import type {
  OutstandingRow, DefaulterGroup, CollectionRow, DiscountRow, InstallmentPlanRow, LedgerRow,
} from "@/app/actions/finance"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { ReportExportButtons } from "@/components/admin/report-export-buttons"

export function ReportsTabs() {
  return (
    <Tabs defaultValue="outstanding">
      <TabsList className="flex-wrap">
        <TabsTrigger value="outstanding">Outstanding</TabsTrigger>
        <TabsTrigger value="defaulters">Defaulters</TabsTrigger>
        <TabsTrigger value="collections">Collections</TabsTrigger>
        <TabsTrigger value="discounts">Discounts</TabsTrigger>
        <TabsTrigger value="installments">Installments</TabsTrigger>
        <TabsTrigger value="ledger">Student Ledger</TabsTrigger>
      </TabsList>
      <TabsContent value="outstanding" className="mt-4"><OutstandingTab /></TabsContent>
      <TabsContent value="defaulters" className="mt-4"><DefaultersTab /></TabsContent>
      <TabsContent value="collections" className="mt-4"><CollectionsTab /></TabsContent>
      <TabsContent value="discounts" className="mt-4"><DiscountsTab /></TabsContent>
      <TabsContent value="installments" className="mt-4"><InstallmentsTab /></TabsContent>
      <TabsContent value="ledger" className="mt-4"><LedgerTab /></TabsContent>
    </Tabs>
  )
}

function OutstandingTab() {
  const [rows, setRows] = React.useState<OutstandingRow[] | null>(null)

  React.useEffect(() => {
    getOutstandingReport().then(setRows)
  }, [])

  if (!rows) return <Skeleton className="h-64 w-full" />

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <ReportExportButtons filename="outstanding-report" rows={rows} />
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Voucher #</TableHead>
              <TableHead>Student</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Due date</TableHead>
              <TableHead>Days late</TableHead>
              <TableHead>Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-muted-foreground text-center">Nothing outstanding.</TableCell></TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.voucher_number}>
                <TableCell>{r.voucher_number}</TableCell>
                <TableCell>{r.student_name}</TableCell>
                <TableCell className="text-muted-foreground">{r.class_name ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground">{r.due_date}</TableCell>
                <TableCell>{r.days_late > 0 ? <Badge variant="destructive">{r.days_late}d</Badge> : "—"}</TableCell>
                <TableCell>Rs. {r.total_amount.toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function DefaultersTab() {
  const [groups, setGroups] = React.useState<DefaulterGroup[] | null>(null)

  React.useEffect(() => {
    getDefaulterReport().then(setGroups)
  }, [])

  if (!groups) return <Skeleton className="h-64 w-full" />

  const allRows = groups.flatMap((g) => g.rows)

  function sendReminder(voucherNumber: string) {
    // TODO(WhatsApp): send an overdue-payment reminder via the WhatsApp
    // Business API once that integration exists. whatsapp_logs is ready.
    toast.info(`Reminder queued for ${voucherNumber} (WhatsApp integration pending)`)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <ReportExportButtons filename="defaulter-report" rows={allRows} />
      </div>
      {groups.map((group) => (
        <div key={group.bucket} className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="text-warning size-4" />
            <h3 className="font-medium">{group.bucket}</h3>
            <Badge variant="secondary">{group.rows.length}</Badge>
          </div>
          {group.rows.length === 0 ? (
            <p className="text-muted-foreground pl-6 text-sm">None</p>
          ) : (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Voucher #</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead className="w-32" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.rows.map((r) => (
                    <TableRow key={r.voucher_number}>
                      <TableCell>{r.voucher_number}</TableCell>
                      <TableCell>{r.student_name}</TableCell>
                      <TableCell className="text-muted-foreground">{r.class_name ?? "—"}</TableCell>
                      <TableCell>Rs. {r.total_amount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" onClick={() => sendReminder(r.voucher_number)}>
                          Send Reminder
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function DateRangeReport<T extends object>({
  fetcher,
  filename,
  columns,
}: {
  fetcher: (start: string, end: string) => Promise<T[]>
  filename: string
  columns: { key: keyof T; label: string; render?: (row: T) => React.ReactNode }[]
}) {
  const firstOfMonth = new Date()
  firstOfMonth.setDate(1)
  const [start, setStart] = React.useState(firstOfMonth.toISOString().slice(0, 10))
  const [end, setEnd] = React.useState(new Date().toISOString().slice(0, 10))
  const [rows, setRows] = React.useState<T[] | null>(null)
  const [isPending, startTransition] = React.useTransition()

  const load = React.useCallback(() => {
    startTransition(async () => {
      setRows(await fetcher(start, end))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, end])

  React.useEffect(() => { load() }, [load])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-end gap-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-muted-foreground text-xs">From</label>
            <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-40" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-muted-foreground text-xs">To</label>
            <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="w-40" />
          </div>
        </div>
        <ReportExportButtons filename={filename} rows={rows ?? []} />
      </div>

      {isPending || !rows ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>{columns.map((c) => <TableHead key={String(c.key)}>{c.label}</TableHead>)}</TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow><TableCell colSpan={columns.length} className="text-muted-foreground text-center">No records in this range.</TableCell></TableRow>
              )}
              {rows.map((row, i) => (
                <TableRow key={i}>
                  {columns.map((c) => (
                    <TableCell key={String(c.key)}>{c.render ? c.render(row) : String(row[c.key] ?? "—")}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

function CollectionsTab() {
  return (
    <DateRangeReport<CollectionRow>
      fetcher={getCollectionsReport}
      filename="collections-report"
      columns={[
        { key: "receipt_number", label: "Receipt #" },
        { key: "student_name", label: "Student" },
        { key: "voucher_number", label: "Voucher #" },
        { key: "amount", label: "Amount", render: (r) => `Rs. ${r.amount.toLocaleString()}` },
        { key: "issue_date", label: "Date" },
      ]}
    />
  )
}

function DiscountsTab() {
  return (
    <DateRangeReport<DiscountRow>
      fetcher={getDiscountsReport}
      filename="discounts-report"
      columns={[
        { key: "student_name", label: "Student" },
        { key: "voucher_number", label: "Voucher #" },
        { key: "type", label: "Type" },
        { key: "value", label: "Value", render: (r) => (r.type === "percentage" ? `${r.value}%` : `Rs. ${r.value}`) },
        { key: "reason", label: "Reason" },
        { key: "created_at", label: "Date", render: (r) => new Date(r.created_at).toLocaleDateString() },
      ]}
    />
  )
}

function InstallmentsTab() {
  const [rows, setRows] = React.useState<InstallmentPlanRow[] | null>(null)

  React.useEffect(() => {
    getInstallmentsReport().then(setRows)
  }, [])

  if (!rows) return <Skeleton className="h-64 w-full" />

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <ReportExportButtons filename="installments-report" rows={rows} />
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Voucher #</TableHead>
              <TableHead>Student</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-muted-foreground text-center">No installment plans.</TableCell></TableRow>
            )}
            {rows.map((r, i) => (
              <TableRow key={i}>
                <TableCell>{r.voucher_number}</TableCell>
                <TableCell>{r.student_name}</TableCell>
                <TableCell>Rs. {r.total_amount.toLocaleString()}</TableCell>
                <TableCell>{r.paid_count} / {r.number_of_installments}</TableCell>
                <TableCell><Badge variant="outline" className="capitalize">{r.status}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function LedgerTab() {
  const [query, setQuery] = React.useState("")
  const [students, setStudents] = React.useState<Array<{ id: string; full_name: string; admission_number: string }>>([])
  const [selectedStudent, setSelectedStudent] = React.useState<{ id: string; full_name: string } | null>(null)
  const [rows, setRows] = React.useState<LedgerRow[] | null>(null)

  React.useEffect(() => {
    const timeout = setTimeout(() => {
      if (query.length >= 2) searchStudentsForLedger(query).then(setStudents)
      else setStudents([])
    }, 300)
    return () => clearTimeout(timeout)
  }, [query])

  function selectStudent(s: { id: string; full_name: string }) {
    setSelectedStudent(s)
    setStudents([])
    setQuery("")
    getStudentLedgerReport(s.id).then(setRows)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative max-w-sm">
        <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search student by name or admission #…"
          className="pl-8"
        />
        {students.length > 0 && (
          <div className="bg-popover absolute z-10 mt-1 w-full rounded-md border shadow-md">
            {students.map((s) => (
              <button
                key={s.id}
                onClick={() => selectStudent(s)}
                className="hover:bg-accent flex w-full flex-col px-3 py-2 text-left text-sm"
              >
                <span>{s.full_name}</span>
                <span className="text-muted-foreground text-xs">{s.admission_number}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedStudent && rows && (
        <>
          <div className="flex items-center justify-between">
            <p className="font-medium">{selectedStudent.full_name}&apos;s ledger</p>
            <ReportExportButtons filename={`ledger-${selectedStudent.full_name}`} rows={rows} />
          </div>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Balance after</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow><TableCell colSpan={4} className="text-muted-foreground text-center">No ledger entries yet.</TableCell></TableRow>
                )}
                {rows.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{r.entry_type}</Badge></TableCell>
                    <TableCell className={r.amount < 0 ? "text-success" : ""}>
                      {r.amount < 0 ? "-" : ""}Rs. {Math.abs(r.amount).toLocaleString()}
                    </TableCell>
                    <TableCell>Rs. {r.balance_after.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}
