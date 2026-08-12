"use client"

import { useEffect } from "react"
import { AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // In production this is a good place to forward to an error-tracking
    // service (Sentry, etc.) — logging here at minimum keeps the digest
    // (Next.js's server-side error reference) visible for support requests.
    console.error(error)
  }, [error])

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <AlertTriangle className="text-destructive size-12" />
      <div>
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          An unexpected error occurred. Try again, and if it keeps happening, contact support
          {error.digest && <> and mention reference <code className="bg-muted rounded px-1">{error.digest}</code></>}.
        </p>
      </div>
      <Button onClick={reset}>Try again</Button>
    </div>
  )
}
