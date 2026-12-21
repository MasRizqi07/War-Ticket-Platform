import Link from 'next/link'
import { ConcertGrid } from '@/components/concert-grid'
import { SearchAndFilter } from '@/components/search-and-filter'
import { CatalogNotice } from '@/components/catalog-notice'
import { parseFilters, type Params } from '@/lib/catalog'
import { getCatalog } from '@/lib/queries/concerts'
import { pageSize } from '@/lib/queries/published'

export const metadata = { title: 'Jadwal konser | War Ticket' }

export default async function ConcertsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams
  const filters = parseFilters(params)
  const page = typeof params.page === 'string' && /^[1-9]\d{0,6}$/.test(params.page) ? Number(params.page) : 1
  const data = await getCatalog(filters, page).catch(() => null)
  const cities = data?.cities ?? []
  if (filters.city && !cities.includes(filters.city)) cities.push(filters.city)
  const pageLink = (number: number) => {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) {
      if (key !== 'error' && value) query.set(key, value)
    }
    query.set('page', String(number))
    return '/concerts?' + query.toString()
  }
  return (
    <main id="main-content" tabIndex={-1} className="container-shell flex-1 py-10">
      <h1 className="mb-6 font-display text-6xl">Jadwal konser</h1>
      <CatalogNotice failed={!data} />
      {data && <>
        <form id="clear-filters" action="/concerts" />
        <SearchAndFilter key={JSON.stringify(filters)} cities={cities} filters={filters} />
        {filters.error ? <p className="mt-6" role="alert">{filters.error}</p> : <>
          <h2 className="my-6 text-lg font-bold" aria-live="polite">{data.total} konser ditemukan</h2>
          {data.items.length ? <ConcertGrid items={data.items} /> :
            <p>{page > 1 ? 'Halaman ini kosong.' : cities.length ? 'Coba kata lain atau hapus filter untuk melihat semua konser.' : 'Belum ada jadwal konser. Cek lagi nanti.'}</p>}
          {(page > 1 || data.total > pageSize) && <nav className="mt-8 flex flex-wrap items-center gap-5" aria-label="Halaman konser">
            {page > 1 && <Link className="text-link" href={pageLink(data.items.length ? page - 1 : 1)}>{data.items.length ? 'Sebelumnya' : 'Halaman pertama'}</Link>}
            <span aria-current="page">Halaman {page}</span>
            {page * pageSize < data.total && <Link className="text-link" href={pageLink(page + 1)}>Berikutnya</Link>}
          </nav>}
        </>}
      </>}
    </main>
  )
}
