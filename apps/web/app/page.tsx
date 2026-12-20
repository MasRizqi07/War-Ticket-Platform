import Link from 'next/link'
import { HeroContent } from '@/components/hero-content'
import { ConcertGrid } from '@/components/concert-grid'
import { getFeaturedConcerts } from '@/lib/queries/concerts'
import { listing } from '@/lib/catalog'
import { CatalogNotice } from '@/components/catalog-notice'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const now = Date.now()
  const concerts = await getFeaturedConcerts(now).catch(() => null)
  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <HeroContent />
      <section className="container-shell py-10 sm:py-14">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6">
          <h2 className="font-display text-5xl">Konser pilihan</h2>
          <Link className="text-link" href="/concerts">Semua konser</Link>
        </div>
        <CatalogNotice failed={!concerts} />
        {concerts && (concerts.length
          ? <ConcertGrid items={concerts.map(c => listing(c, now))} />
          : <p>Belum ada konser pilihan. Lihat jadwal lengkap di Semua konser.</p>)}
      </section>
    </main>
  )
}
