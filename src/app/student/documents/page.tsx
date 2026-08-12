import { listMyDocuments } from "@/app/actions/documents"
import { MyDocumentsList } from "@/components/shared/my-documents-list"

export default async function StudentDocumentsPage() {
  const documents = await listMyDocuments()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Documents</h1>
        <p className="text-muted-foreground text-sm">Your uploaded records and school documents.</p>
      </div>
      <MyDocumentsList documents={documents} />
    </div>
  )
}
