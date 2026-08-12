"use client"

import { useEffect } from "react"
import { AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"

export function PortalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16 text-center">
      <AlertTriangle className="text-destructive size-8" />
      <div>
        <p className="font-medium">Something went wrong loading this page</p>
        <p className="text-muted-foreground mt-1 text-sm">
          {error.digest && <>Reference: <code className="bg-muted rounded px-1">{error.digest}</code></>}
        </p>
      </div>
      <Button variant="outline" onClick={reset}>Try again</Button>
    </div>
  )
}
