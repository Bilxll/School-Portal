import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type StatTone = "grape" | "sky" | "mint" | "tangerine" | "coral"

// Each tone is a full color wash (not a neutral card with a thin accent) —
// a row of these reads instantly by color the way the category cards in a
// consumer finance app do, but the palette itself is tuned for a school:
// calm enough for daily use, not a crypto-wallet neon.
const TONE_STYLES: Record<StatTone, { wash: string; chip: string; value: string }> = {
  grape: {
    wash: "bg-[oklch(0.56_0.23_293_/_0.1)] dark:bg-[oklch(0.72_0.19_293_/_0.16)]",
    chip: "bg-[oklch(0.56_0.23_293)] dark:bg-[oklch(0.72_0.19_293)]",
    value: "text-[oklch(0.56_0.23_293)] dark:text-[oklch(0.85_0.12_293)]",
  },
  sky: {
    wash: "bg-[oklch(0.72_0.15_230_/_0.12)] dark:bg-[oklch(0.75_0.14_230_/_0.16)]",
    chip: "bg-[oklch(0.6_0.16_230)] dark:bg-[oklch(0.75_0.14_230)]",
    value: "text-[oklch(0.5_0.14_230)] dark:text-[oklch(0.82_0.1_230)]",
  },
  mint: {
    wash: "bg-[oklch(0.72_0.19_156_/_0.12)] dark:bg-[oklch(0.75_0.18_156_/_0.16)]",
    chip: "bg-[oklch(0.62_0.19_156)] dark:bg-[oklch(0.75_0.18_156)]",
    value: "text-[oklch(0.5_0.17_156)] dark:text-[oklch(0.82_0.14_156)]",
  },
  tangerine: {
    wash: "bg-[oklch(0.79_0.16_70_/_0.14)] dark:bg-[oklch(0.8_0.15_70_/_0.16)]",
    chip: "bg-[oklch(0.68_0.17_60)] dark:bg-[oklch(0.8_0.15_70)]",
    value: "text-[oklch(0.5_0.15_55)] dark:text-[oklch(0.85_0.13_70)]",
  },
  coral: {
    wash: "bg-[oklch(0.64_0.22_18_/_0.1)] dark:bg-[oklch(0.68_0.21_18_/_0.16)]",
    chip: "bg-[oklch(0.64_0.22_18)] dark:bg-[oklch(0.68_0.21_18)]",
    value: "text-[oklch(0.56_0.2_18)] dark:text-[oklch(0.82_0.13_18)]",
  },
}

interface StatCardProps {
  label: string
  value: string | number
  icon: LucideIcon
  tone?: StatTone
  hint?: string
  className?: string
}

export function StatCard({ label, value, icon: Icon, tone = "grape", hint, className }: StatCardProps) {
  const t = TONE_STYLES[tone]

  return (
    <div className={cn("flex flex-col gap-4 rounded-2xl p-4", t.wash, className)}>
      <div className="flex items-center justify-between">
        <span className="text-foreground/70 text-xs font-semibold tracking-wide uppercase">{label}</span>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-white shadow-sm", t.chip)}>
          <Icon className="size-4.5" />
        </span>
      </div>
      <div>
        <span className={cn("text-3xl font-bold tabular-nums", t.value)}>{value}</span>
        {hint && <p className="text-foreground/60 mt-0.5 text-xs font-medium">{hint}</p>}
      </div>
    </div>
  )
}
