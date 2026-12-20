import Link from 'next/link'
import { getConcerts } from '@/lib/queries/concerts'
import { CatalogNotice } from '@/components/catalog-notice'
import { listing, schedule, statuses, locationName } from '@/lib/catalog'

export const metadata = { title: 'Daftar konser publik | War Ticket' }

export default async function OrganizerEventsPage() {
  const events = await getConcerts().catch(() => null)
  const now = Date.now()
  return (
    <main id="main-content" tabIndex={-1} className="container-shell flex-1 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-5xl">Daftar konser publik</h1>
        <Link className="gold-action" href="/organizer/events/new">Buat konser</Link>
      </div>
      <CatalogNotice failed={!events} />
      {events && !events.length && <p>Belum ada konser. Pilih Buat konser untuk menambahkan jadwal.</p>}
      <ul>
        {events?.map(event => (
          <li key={event.id} className="grid items-center gap-4 border-t py-6 md:grid-cols-[2fr_1fr_auto]">
            <div>
              <h2 className="font-display text-3xl">{event.title}</h2>
              <time dateTime={event.date}>{schedule(event.date)}</time>
              <p className="text-muted-foreground">{locationName(event.venue, event.city)}</p>
            </div>
            <p>{statuses[listing(event, now).status]} · {event.ticket_tiers.length} kategori</p>
            <Link href={'/concerts/' + encodeURIComponent(event.id)} className="text-link">
              Lihat konser<span className="sr-only"> {event.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
