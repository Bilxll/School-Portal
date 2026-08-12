"use client"

import Link from "next/link"
import { ReceiptText } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { VoucherListItem } from "@/app/actions/fees"

const statusVariant: Record<string, "success" | "secondary" | "destructive" | "warning" | "outline"> = {
  paid: "success",
  unpaid: "outline",
  pending_verification: "secondary",
  overdue: "destructive",
  cancelled: "outline",
}

export function VouchersTable({ vouchers }: { vouchers: VoucherListItem[] }) {
  if (vouchers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <ReceiptText className="text-muted-foreground size-8" />
        <p className="font-medium">No vouchers found</p>
        <p className="text-muted-foreground text-sm">Generate vouchers from the Fees page to get started.</p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Voucher #</TableHead>
            <TableHead>Student</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Month</TableHead>
            <TableHead>Due date</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vouchers.map((v) => (
            <TableRow key={v.id}>
              <TableCell>
                <Link href={`/admin/fees/vouchers/${v.id}`} className="font-medium hover:underline">
                  {v.voucher_number}
                </Link>
              </TableCell>
              <TableCell>{v.student_name}</TableCell>
              <TableCell className="text-muted-foreground">
                {v.class_name ? `${v.class_name}${v.section_name ? " - " + v.section_name : ""}` : "—"}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {new Date(v.month).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
              </TableCell>
              <TableCell className="text-muted-foreground">{v.due_date}</TableCell>
              <TableCell>Rs. {v.total_amount.toLocaleString()}</TableCell>
              <TableCell>
                <Badge variant={statusVariant[v.status] ?? "outline"} className="capitalize">
                  {v.status.replace("_", " ")}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
