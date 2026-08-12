import { Skeleton } from "@/components/ui/skeleton"

// Generic per-portal loading state (Next.js loading.tsx convention). Shows
// while a server component page is fetching data, for any route under the
// segment this is placed in that doesn't define a more specific loading.tsx
// of its own.
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
