"use client"

import * as React from "react"
import { Loader2, Sparkles, Send } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

import { generateReportCardsAction, publishReportCardsAction } from "@/app/actions/academics"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export function ExamActions({ examId, alreadyGenerated }: { examId: string; alreadyGenerated: boolean }) {
  const router = useRouter()
  const [isGenerating, startGenerate] = React.useTransition()
  const [isPublishing, startPublish] = React.useTransition()

  function handleGenerate() {
    startGenerate(async () => {
      const result = await generateReportCardsAction(examId)
      if (result.success) { toast.success("Report cards generated"); router.refresh() }
      else toast.error(result.error ?? "Could not generate report cards.")
    })
  }

  function handlePublish() {
    startPublish(async () => {
      const result = await publishReportCardsAction(examId)
      if (result.success) { toast.success("Report cards published to students"); router.refresh() }
      else toast.error(result.error ?? "Could not publish report cards.")
    })
  }

  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={handleGenerate} disabled={isGenerating}>
        {isGenerating ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {alreadyGenerated ? "Regenerate" : "Generate"} Report Cards
      </Button>
      {alreadyGenerated && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button disabled={isPublishing}>
              {isPublishing && <Loader2 className="animate-spin" />}
              <Send /> Publish
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Publish report cards?</AlertDialogTitle>
              <AlertDialogDescription>
                Students and parents will immediately be able to view and download their report cards.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handlePublish}>Publish</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
