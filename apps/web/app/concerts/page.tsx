import { ConcertGrid } from '@/components/concert-grid'
import { SearchAndFilter } from '@/components/search-and-filter'
import { CatalogNotice } from '@/components/catalog-notice'
import { findListings, parseFilters, type Params } from '@/lib/catalog'
import { getConcerts } from '@/lib/queries/concerts'

export const metadata = { title: 'Jadwal konser | War Ticket' }

export default async function ConcertsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const filters = parseFilters(await searchParams)
  const concerts = await getConcerts().catch(() => null)
  const cities = [...new Set((concerts ?? []).map(c => c.city))].sort()
  if (filters.city && !cities.includes(filters.city)) cities.push(filters.city)
  const items = findListings(concerts ?? [], filters, Date.now())
  return (
    <main id="main-content" tabIndex={-1} className="container-shell flex-1 py-10">
      <h1 className="mb-6 font-display text-6xl">Jadwal konser</h1>
      <CatalogNotice failed={!concerts} />
      {concerts && <>
        <form id="clear-filters" action="/concerts" />
        <SearchAndFilter key={JSON.stringify(filters)} cities={cities} filters={filters} />
        {filters.error ? <p className="mt-6" role="alert">{filters.error}</p> : <>
          <h2 className="my-6 text-lg font-bold" aria-live="polite">{items.length} konser ditemukan</h2>
          {items.length ? <ConcertGrid items={items} /> :
            <p>{concerts.length ? 'Coba kata lain atau hapus filter untuk melihat semua konser.' : 'Belum ada jadwal konser. Cek lagi nanti.'}</p>}
        </>}
      </>}
    </main>
  )
}
