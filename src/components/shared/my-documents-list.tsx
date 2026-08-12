"use client"

import * as React from "react"
import { FileText, FolderOpen } from "lucide-react"
import { toast } from "sonner"

import { getSignedDocumentUrl } from "@/app/actions/documents"
import type { DocumentItem } from "@/app/actions/documents"
import { DOC_TYPE_LABELS } from "@/lib/document-types"
import { Card, CardContent } from "@/components/ui/card"

export function MyDocumentsList({ documents }: { documents: DocumentItem[] }) {
  const [isPending, startTransition] = React.useTransition()

  function handleView(path: string) {
    startTransition(async () => {
      const url = await getSignedDocumentUrl(path)
      if (url) window.open(url, "_blank")
      else toast.error("Could not open this document.")
    })
  }

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <FolderOpen className="text-muted-foreground size-8" />
        <p className="font-medium">No documents yet</p>
        <p className="text-muted-foreground text-sm">Documents uploaded by the school will appear here.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {documents.map((doc) => (
        <Card key={doc.id}>
          <CardContent className="flex items-center justify-between py-3">
            <button
              onClick={() => handleView(doc.file_url)}
              disabled={isPending}
              className="flex items-center gap-2 text-sm hover:underline"
            >
              <FileText className="text-muted-foreground size-4" />
              {DOC_TYPE_LABELS[doc.doc_type] ?? doc.doc_type}
            </button>
            <span className="text-muted-foreground text-xs">
              {new Date(doc.uploaded_at).toLocaleDateString()}
            </span>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
