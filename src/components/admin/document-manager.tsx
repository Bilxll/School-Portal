"use client"

import * as React from "react"
import { useActionState } from "react"
import { FileText, Loader2, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { createClient } from "@/lib/supabase/client"
import { recordDocumentAction, deleteDocumentAction, getSignedDocumentUrl } from "@/app/actions/documents"
import type { DocumentItem } from "@/app/actions/documents"
import { DOC_TYPE_LABELS } from "@/lib/document-types"
import type { FormActionResult } from "@/lib/action-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

const DOC_TYPES = Object.entries(DOC_TYPE_LABELS)

const initialState: FormActionResult = { error: null, success: false }

export function DocumentManager({
  ownerType,
  ownerId,
  documents,
}: {
  ownerType: "student" | "teacher" | "school"
  ownerId: string | null
  documents: DocumentItem[]
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Documents</CardTitle>
        <UploadDocumentDialog ownerType={ownerType} ownerId={ownerId} />
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {documents.length === 0 ? (
          <p className="text-muted-foreground text-sm">No documents uploaded yet.</p>
        ) : (
          documents.map((doc) => <DocumentRow key={doc.id} document={doc} />)
        )}
      </CardContent>
    </Card>
  )
}

function DocumentRow({ document }: { document: DocumentItem }) {
  const [isPending, startTransition] = React.useTransition()

  function handleView() {
    startTransition(async () => {
      const url = await getSignedDocumentUrl(document.file_url)
      if (url) window.open(url, "_blank")
      else toast.error("Could not open this document.")
    })
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteDocumentAction(document.id)
      if (result.success) toast.success("Document removed")
      else toast.error(result.error ?? "Could not delete document.")
    })
  }

  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
      <button onClick={handleView} className="flex items-center gap-2 hover:underline" disabled={isPending}>
        <FileText className="text-muted-foreground size-4" />
        {DOC_TYPE_LABELS[document.doc_type] ?? document.doc_type}
      </button>
      <Button size="icon" variant="ghost" onClick={handleDelete} disabled={isPending}>
        <Trash2 className="text-destructive size-3.5" />
      </Button>
    </div>
  )
}

function UploadDocumentDialog({
  ownerType,
  ownerId,
}: {
  ownerType: "student" | "teacher" | "school"
  ownerId: string | null
}) {
  const [open, setOpen] = React.useState(false)
  const [fileUrl, setFileUrl] = React.useState("")
  const [isUploading, setIsUploading] = React.useState(false)
  const [state, formAction, isPending] = useActionState(recordDocumentAction, initialState)

  React.useEffect(() => {
    if (state.success) { toast.success("Document uploaded"); setTimeout(() => setOpen(false), 0) }
    else if (state.error) toast.error(state.error)
  }, [state])

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploading(true)
    try {
      const supabase = createClient()
      const folder = ownerType === "school" ? "school" : `${ownerType}/${ownerId}`
      const path = `${folder}/${Date.now()}-${file.name}`
      const { error } = await supabase.storage.from("documents").upload(path, file)
      if (error) {
        toast.error("Upload failed: " + error.message)
        return
      }
      setFileUrl(path)
      toast.success("File uploaded")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><Plus /> Upload</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Upload Document</DialogTitle>
          <DialogDescription>Stored securely — only visible to admin and the document&apos;s owner.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="ownerType" value={ownerType} />
          <input type="hidden" name="ownerId" value={ownerId ?? ""} />
          <input type="hidden" name="fileUrl" value={fileUrl} />

          <div className="flex flex-col gap-1.5">
            <Label>Document type</Label>
            <Select name="docType" defaultValue="other">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {DOC_TYPES.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="file">File</Label>
            <Input id="file" type="file" onChange={handleFileChange} />
            {isUploading && <p className="text-muted-foreground flex items-center gap-1 text-xs"><Loader2 className="size-3 animate-spin" /> Uploading…</p>}
            {fileUrl && !isUploading && <p className="text-success text-xs">✓ Uploaded</p>}
            {state.fieldErrors?.fileUrl && <p className="text-destructive text-xs">{state.fieldErrors.fileUrl[0]}</p>}
          </div>

          {state.error && !state.fieldErrors && <p className="text-destructive text-sm">{state.error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={isPending || isUploading || !fileUrl}>
              {isPending && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
