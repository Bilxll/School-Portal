import { listMyAnnouncements } from "@/app/actions/announcements"
import { AnnouncementsFeed } from "@/components/shared/announcements-feed"

export default async function StudentAnnouncementsPage() {
  const announcements = await listMyAnnouncements()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Announcements</h1>
        <p className="text-muted-foreground text-sm">Updates from the school.</p>
      </div>
      <AnnouncementsFeed announcements={announcements} />
    </div>
  )
}
