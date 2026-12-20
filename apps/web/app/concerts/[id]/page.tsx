import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ConcertHero } from '@/components/concerts/concert-hero'
import { SubscribeButton } from '@/components/concerts/subscribe-button'
import { CatalogNotice } from '@/components/catalog-notice'
import { TicketTierCard } from '@/components/ticket-tier-card'
import { getConcertById } from '@/lib/queries/concerts'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { listing, statuses } from '@/lib/catalog'

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props) {
  const concert = await getConcertById((await params).id).catch(() => undefined)
  if (!concert) return { title: 'Detail konser | War Ticket' }
  return {
    title: concert.title + ' | War Ticket',
    description: concert.description,
    ...(concert.image_url ? { openGraph: { images: [concert.image_url] } } : {}),
  }
}

export default async function ConcertDetailPage({ params }: Props) {
  const concert = await getConcertById((await params).id).catch(() => undefined)
  if (concert === null) notFound()
  if (!concert) return <main id="main-content" className="container-shell py-12"><h1 className="font-display text-5xl">Detail konser</h1><CatalogNotice failed /></main>
  const { status, open } = listing(concert, Date.now())
  const live = isSupabaseConfigured()
  const tiers = [...concert.ticket_tiers].sort((a,b) => a.sort_order - b.sort_order)
  return (
    <main id="main-content" tabIndex={-1} className="container-shell flex-1 pb-12 [overflow-wrap:anywhere]">
      <Link className="text-link my-4" href="/concerts">Semua konser</Link>
      <CatalogNotice />
      <ConcertHero concert={concert} />
      {concert.description && <p className="mt-6 max-w-3xl leading-7">{concert.description}</p>}
      <section className="mt-10 border-t pt-8">
        <h2 className="font-display text-4xl">Kategori tiket</h2>
        <p className="my-4">{statuses[status]}{status === 'pending' && '. Cek jadwal lagi nanti.'}</p>
        {open && live && <p className="mb-4">Pilih kategori dan jumlah tiket saat giliranmu tiba. Stok bisa berubah selama kamu mengantre.</p>}
        {live && status !== 'ended' && <div className="flex flex-wrap items-center gap-4">
          {open && <Link prefetch={false} className="gold-action" href={{ pathname: '/waiting-room', query: { eventId: concert.id } }}>Masuk antrean</Link>}
          <SubscribeButton eventId={concert.id} />
        </div>}
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tiers.map(tier => <TicketTierCard key={tier.id} tier={tier} open={open && live} />)}
        </div>
      </section>
    </main>
  )
}
