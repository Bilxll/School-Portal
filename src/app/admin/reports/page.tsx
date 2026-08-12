import { DollarSign, Wallet, ClipboardCheck, TrendingDown, Tag, AlertCircle } from "lucide-react"
import { getFinanceSummary, getRevenueSeries, getRevenueByClass, getPaymentStatusCounts } from "@/app/actions/finance"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FinanceCharts } from "@/components/admin/finance-charts"
import { ReportsTabs } from "@/components/admin/reports-tabs"

export default async function ReportsPage() {
  const [summary, revenueSeries, revenueByClass, statusCounts] = await Promise.all([
    getFinanceSummary(),
    getRevenueSeries(6),
    getRevenueByClass(),
    getPaymentStatusCounts(),
  ])

  const cards = [
    { label: "Revenue Today", value: summary.revenueToday, icon: DollarSign },
    { label: "Revenue This Month", value: summary.revenueThisMonth, icon: Wallet },
    { label: "Outstanding", value: summary.outstanding, icon: AlertCircle },
    { label: "Pending Verifications", value: summary.pendingVerifications, icon: ClipboardCheck, isCount: true },
    { label: "Discounts This Month", value: summary.discountsThisMonth, icon: Tag },
    { label: "Late Fees This Month", value: summary.lateFeesThisMonth, icon: TrendingDown },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Finance Dashboard &amp; Reports</h1>
        <p className="text-muted-foreground text-sm">Revenue, outstanding balances, and detailed reports.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-0">
              <CardTitle className="text-muted-foreground text-xs font-normal">{c.label}</CardTitle>
              <c.icon className="text-muted-foreground size-4" />
            </CardHeader>
            <CardContent className="text-lg font-semibold">
              {c.isCount ? c.value : `Rs. ${c.value.toLocaleString()}`}
            </CardContent>
          </Card>
        ))}
      </div>

      <FinanceCharts revenueSeries={revenueSeries} revenueByClass={revenueByClass} statusCounts={statusCounts} />

      <div>
        <h2 className="mb-3 text-lg font-semibold">Reports</h2>
        <ReportsTabs />
      </div>
    </div>
  )
}
