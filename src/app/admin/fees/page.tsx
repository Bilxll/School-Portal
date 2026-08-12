import Link from "next/link"
import { ArrowRight, ClipboardCheck } from "lucide-react"
import { listFeeStructures } from "@/app/actions/fees"
import { listClassesWithSections, listSessions } from "@/app/actions/classes"
import { FeeStructuresManager } from "@/components/admin/fee-structures-manager"
import { GenerateVouchersDialog } from "@/components/admin/generate-vouchers-dialog"
import { Button } from "@/components/ui/button"

export default async function FeesPage() {
  const sessions = await listSessions()
  const currentSession = sessions.find((s) => s.is_current) ?? sessions[0]

  const [structures, classes] = await Promise.all([
    listFeeStructures(currentSession?.id),
    listClassesWithSections(currentSession?.id),
  ])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold">Fees</h1>
          <p className="text-muted-foreground text-sm">
            Set fee structures per class, then generate monthly vouchers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {currentSession && <GenerateVouchersDialog classes={classes} sessionId={currentSession.id} />}
          <Button asChild variant="outline">
            <Link href="/admin/fees/payments">
              <ClipboardCheck /> Verify Payments
            </Link>
          </Button>
          <Button asChild>
            <Link href="/admin/fees/vouchers">
              View Vouchers <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>

      {currentSession && (
        <FeeStructuresManager structures={structures} classes={classes} sessionId={currentSession.id} />
      )}
    </div>
  )
}
