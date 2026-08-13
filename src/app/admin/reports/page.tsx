import { DollarSign, Wallet, ClipboardCheck, TrendingDown, Tag, AlertCircle } from "lucide-react"
import { getFinanceSummary, getRevenueSeries, getRevenueByClass, getPaymentStatusCounts } from "@/app/actions/finance"
import { StatCard } from "@/components/shared/stat-card"
import { FinanceCharts } from "@/components/admin/finance-charts"
import { ReportsTabs } from "@/components/admin/reports-tabs"

export default async function ReportsPage() {
  const [summary, revenueSeries, revenueByClass, statusCounts] = await Promise.all([
    getFinanceSummary(),
    getRevenueSeries(6),
    getRevenueByClass(),
    getPaymentStatusCounts(),
  ])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Finance Dashboard &amp; Reports</h1>
        <p className="text-muted-foreground text-sm">Revenue, outstanding balances, and detailed reports.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Revenue Today" value={`Rs. ${summary.revenueToday.toLocaleString()}`} icon={DollarSign} tone="mint" />
        <StatCard label="Revenue This Month" value={`Rs. ${summary.revenueThisMonth.toLocaleString()}`} icon={Wallet} tone="sky" />
        <StatCard label="Outstanding" value={`Rs. ${summary.outstanding.toLocaleString()}`} icon={AlertCircle} tone="coral" />
        <StatCard
          label="Pending Verifications"
          value={summary.pendingVerifications}
          icon={ClipboardCheck}
          tone="tangerine"
        />
        <StatCard label="Discounts This Month" value={`Rs. ${summary.discountsThisMonth.toLocaleString()}`} icon={Tag} tone="grape" />
        <StatCard label="Late Fees This Month" value={`Rs. ${summary.lateFeesThisMonth.toLocaleString()}`} icon={TrendingDown} tone="coral" />
      </div>

      <FinanceCharts revenueSeries={revenueSeries} revenueByClass={revenueByClass} statusCounts={statusCounts} />

      <div>
        <h2 className="mb-3 text-lg font-semibold">Reports</h2>
        <ReportsTabs />
      </div>
    </div>
  )
}
