"use client"

import * as React from "react"
import { Loader2, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { updateGradingSystemAction } from "@/app/actions/settings"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

interface Tier { grade: string; minPercentage: number }

export function GradingSystemForm({ initialTiers }: { initialTiers: Tier[] }) {
  const [tiers, setTiers] = React.useState<Tier[]>(initialTiers)
  const [isPending, startTransition] = React.useTransition()

  function updateTier(index: number, field: keyof Tier, value: string) {
    setTiers((prev) =>
      prev.map((t, i) => (i === index ? { ...t, [field]: field === "minPercentage" ? Number(value) : value } : t))
    )
  }

  function addTier() {
    setTiers((prev) => [...prev, { grade: "", minPercentage: 0 }])
  }

  function removeTier(index: number) {
    setTiers((prev) => prev.filter((_, i) => i !== index))
  }

  function handleSave() {
    startTransition(async () => {
      const result = await updateGradingSystemAction({ tiers })
      if (result.success) toast.success("Grading system saved")
      else toast.error(result.error ?? "Could not save grading system.")
    })
  }

  const sorted = [...tiers].sort((a, b) => b.minPercentage - a.minPercentage)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Grading System</CardTitle>
        <CardDescription>
          Used to auto-assign grades on report cards. A percentage gets the highest tier it meets or exceeds.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {tiers.map((tier, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              value={tier.grade}
              onChange={(e) => updateTier(i, "grade", e.target.value)}
              placeholder="Grade (e.g. A+)"
              className="w-32"
            />
            <span className="text-muted-foreground text-sm">min</span>
            <Input
              type="number"
              min="0"
              max="100"
              value={tier.minPercentage}
              onChange={(e) => updateTier(i, "minPercentage", e.target.value)}
              className="w-24"
            />
            <span className="text-muted-foreground text-sm">%</span>
            <Button size="icon" variant="ghost" onClick={() => removeTier(i)}>
              <Trash2 className="text-destructive size-4" />
            </Button>
          </div>
        ))}

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={addTier}>
            <Plus /> Add Tier
          </Button>
          <Button size="sm" onClick={handleSave} disabled={isPending}>
            {isPending && <Loader2 className="animate-spin" />}
            Save
          </Button>
        </div>

        {sorted.length > 0 && (
          <p className="text-muted-foreground text-xs">
            Preview: {sorted.map((t) => `${t.grade} ≥${t.minPercentage}%`).join(" · ")}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
