import { getSchoolSettings } from "@/app/actions/settings"
import { listSessions } from "@/app/actions/classes"
import { GeneralSettingsForm } from "@/components/admin/general-settings-form"
import { GradingSystemForm } from "@/components/admin/grading-system-form"
import { LateFeeRulesForm } from "@/components/admin/late-fee-rules-form"
import { AcademicSessionsManager } from "@/components/admin/academic-sessions-manager"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default async function SettingsPage() {
  const [settings, sessions] = await Promise.all([getSchoolSettings(), listSessions()])

  const gradingSystem = (settings?.grading_system ?? []) as Array<{ grade: string; min_percentage: number }>
  const lateFeeRules = (settings?.late_fee_rules ?? {}) as {
    grace_period_days?: number
    type?: string
    amount?: number
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-muted-foreground text-sm">School information, grading, fees, and academic sessions.</p>
      </div>

      <Tabs defaultValue="general">
        <TabsList className="flex-wrap">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="grading">Grading System</TabsTrigger>
          <TabsTrigger value="fees">Late Fee Rules</TabsTrigger>
          <TabsTrigger value="sessions">Academic Sessions</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="mt-4">
          <GeneralSettingsForm
            schoolName={settings?.school_name ?? ""}
            address={settings?.address ?? null}
            phone={settings?.phone ?? null}
            email={settings?.email ?? null}
            website={settings?.website ?? null}
            logoUrl={settings?.logo_url ?? null}
          />
        </TabsContent>

        <TabsContent value="grading" className="mt-4">
          <GradingSystemForm
            initialTiers={gradingSystem.map((t) => ({ grade: t.grade, minPercentage: t.min_percentage }))}
          />
        </TabsContent>

        <TabsContent value="fees" className="mt-4">
          <LateFeeRulesForm
            gracePeriodDays={lateFeeRules.grace_period_days ?? 5}
            type={lateFeeRules.type ?? "flat"}
            amount={lateFeeRules.amount ?? 0}
          />
        </TabsContent>

        <TabsContent value="sessions" className="mt-4">
          <AcademicSessionsManager sessions={sessions} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
