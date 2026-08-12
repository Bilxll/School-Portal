import { listAnnouncements } from "@/app/actions/announcements"
import { AddAnnouncementDialog } from "@/components/admin/add-announcement-dialog"
import { AnnouncementsFeed } from "@/components/shared/announcements-feed"

export default async function AdminAnnouncementsPage() {
  const announcements = await listAnnouncements()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold">Announcements</h1>
          <p className="text-muted-foreground text-sm">Post updates to the whole school or a specific audience.</p>
        </div>
        <AddAnnouncementDialog />
      </div>
      <AnnouncementsFeed announcements={announcements} canDelete />
    </div>
  )
}
