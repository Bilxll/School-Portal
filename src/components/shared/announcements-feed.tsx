"use client"

import * as React from "react"
import { Megaphone, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { deleteAnnouncementAction } from "@/app/actions/announcements"
import type { AnnouncementItem } from "@/app/actions/announcements"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

const TYPE_VARIANT: Record<string, "destructive" | "warning" | "secondary" | "outline"> = {
  emergency: "destructive",
  holiday: "warning",
  exam: "secondary",
  fee: "secondary",
  meeting: "outline",
  general: "outline",
}

export function AnnouncementsFeed({
  announcements,
  canDelete = false,
}: {
  announcements: AnnouncementItem[]
  canDelete?: boolean
}) {
  const [isPending, startTransition] = React.useTransition()

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await deleteAnnouncementAction(id)
      if (result.success) toast.success("Announcement removed")
      else toast.error(result.error ?? "Could not delete announcement.")
    })
  }

  if (announcements.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <Megaphone className="text-muted-foreground size-8" />
        <p className="font-medium">No announcements yet</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {announcements.map((a) => (
        <Card key={a.id}>
          <CardContent className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <p className="font-medium">{a.title}</p>
                <Badge variant={TYPE_VARIANT[a.type] ?? "outline"} className="capitalize">{a.type}</Badge>
              </div>
              <p className="text-muted-foreground text-sm whitespace-pre-wrap">{a.body}</p>
              <p className="text-muted-foreground text-xs">{new Date(a.created_at).toLocaleString()}</p>
            </div>
            {canDelete && (
              <Button size="icon" variant="ghost" onClick={() => handleDelete(a.id)} disabled={isPending}>
                <Trash2 className="text-destructive size-4" />
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
