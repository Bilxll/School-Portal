"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"

import { globalSearch } from "@/app/actions/search"
import type { SearchResult } from "@/app/actions/search"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"

export function GlobalSearch() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [results, setResults] = React.useState<SearchResult[]>([])
  const [isPending, startTransition] = React.useTransition()

  React.useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener("keydown", handleKeydown)
    return () => window.removeEventListener("keydown", handleKeydown)
  }, [])

  React.useEffect(() => {
    const timeout = setTimeout(() => {
      if (query.trim().length >= 2) {
        startTransition(async () => setResults(await globalSearch(query)))
      } else {
        setResults([])
      }
    }, 300)
    return () => clearTimeout(timeout)
  }, [query])

  function handleSelect(result: SearchResult) {
    setOpen(false)
    setQuery("")
    setResults([])
    router.push(result.href)
  }

  return (
    <>
      <Button variant="outline" size="sm" className="text-muted-foreground gap-2" onClick={() => setOpen(true)}>
        <Search className="size-4" />
        <span className="hidden sm:inline">Search…</span>
        <kbd className="bg-muted hidden rounded px-1.5 py-0.5 text-xs sm:inline">⌘K</kbd>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-24 max-w-lg translate-y-0 gap-0 p-0 sm:max-w-lg" showCloseButton={false}>
          <DialogTitle className="sr-only">Global Search</DialogTitle>
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="text-muted-foreground size-4 shrink-0" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search students, teachers, vouchers, receipts, classes…"
              className="border-0 shadow-none focus-visible:ring-0"
            />
          </div>

          <div className="max-h-80 overflow-y-auto p-2">
            {isPending && <p className="text-muted-foreground p-3 text-sm">Searching…</p>}
            {!isPending && query.trim().length >= 2 && results.length === 0 && (
              <p className="text-muted-foreground p-3 text-sm">No results for &ldquo;{query}&rdquo;.</p>
            )}
            {!isPending &&
              results.map((r) => (
                <button
                  key={`${r.category}-${r.id}`}
                  onClick={() => handleSelect(r)}
                  className="hover:bg-accent flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm"
                >
                  <div>
                    <p className="font-medium">{r.title}</p>
                    <p className="text-muted-foreground text-xs">{r.subtitle}</p>
                  </div>
                  <Badge variant="outline">{r.category}</Badge>
                </button>
              ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
