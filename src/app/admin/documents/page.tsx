import { listDocuments } from "@/app/actions/documents"
import { DocumentManager } from "@/components/admin/document-manager"

export default async function SchoolDocumentsPage() {
  const documents = await listDocuments("school", null)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">School Documents</h1>
        <p className="text-muted-foreground text-sm">Files visible to every signed-in user — policies, forms, notices.</p>
      </div>
      <DocumentManager ownerType="school" ownerId={null} documents={documents} />
    </div>
  )
}
