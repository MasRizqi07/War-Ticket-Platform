import type { ConcertWithTiers } from './types/database'

export const genres = { pop: 'Pop', rock: 'Rock', jazz: 'Jazz', electronic: 'Elektronik', hiphop: 'Hip-hop', indie: 'Indie', other: 'Lainnya' }
export const statuses = { available: 'Tersedia', limited: 'Terbatas', soldout: 'Habis', pending: 'Belum ada kategori', closed: 'Penjualan belum dibuka atau sedang dijeda', ended: 'Sudah berlangsung' }
export const sorts = { date: 'Tanggal terdekat', price: 'Harga terendah', title: 'Nama konser' }

export type Params = Record<string, string | string[] | undefined>

export function parseFilters(params: Params) {
  const read = (key: string) => {
    const value = params[key]
    return typeof value === 'string' ? value.trim().slice(0, 120) : ''
  }
  const option = (key: string, options: object) => Object.hasOwn(options, read(key)) ? read(key) : ''
  const minPrice = read('minPrice')
  const maxPrice = read('maxPrice')
  const invalid = [minPrice, maxPrice].some(value => value && !/^\d{1,12}$/.test(value))
  const error = invalid ? 'Masukkan harga dalam rupiah, maksimal 12 digit tanpa tanda baca.'
    : maxPrice && Number(minPrice) > Number(maxPrice) ? 'Harga minimum melebihi harga maksimum.' : ''
  return {
    q: read('q'), city: read('city'), category: option('category', genres),
    status: option('status', statuses), sort: option('sort', sorts) || 'date',
    minPrice, maxPrice, error,
  }
}

export function listing(concert: ConcertWithTiers, now: number) {
  let price: number | null = null
  for (const tier of concert.ticket_tiers) {
    if ((tier.remaining ?? tier.capacity - tier.sold) > 0 && (price === null || tier.price < price)) price = tier.price
  }
  const status = Date.parse(concert.date) <= now ? 'ended'
    : concert.on_sale === false ? 'closed'
    : concert.status === 'soldout' ? 'soldout'
    : !concert.ticket_tiers.length ? 'pending'
    : price === null ? 'soldout' : concert.status
  const open = status === 'available' || status === 'limited'
  return { concert, status, price: open ? price : null, open } as const
}

export type Listing = ReturnType<typeof listing>

export function findListings(concerts: ConcertWithTiers[], filters: ReturnType<typeof parseFilters>, now: number) {
  if (filters.error) return []
  const { q, city, category, status, minPrice, maxPrice, sort } = filters
  const term = q.toLocaleLowerCase('id-ID')
  const results = concerts.filter(c =>
    (!city || c.city === city) && (!category || c.category === category) &&
    (!term || [c.artist, c.title, c.venue, c.city].some(s => s.toLocaleLowerCase('id-ID').includes(term)))
  ).map(c => listing(c, now)).filter(item =>
    (!status || item.status === status) &&
    (!minPrice || (item.price !== null && item.price >= Number(minPrice))) &&
    (!maxPrice || (item.price !== null && item.price <= Number(maxPrice)))
  )
  return results.sort((a,b) => {
    if (sort === 'title') return a.concert.title.localeCompare(b.concert.title, 'id')
    if (sort === 'price' && a.price !== b.price) return (a.price ?? Infinity) - (b.price ?? Infinity)
    const x = Date.parse(a.concert.date)
    const y = Date.parse(b.concert.date)
    if (x <= now && y <= now) return y - x
    if (x <= now || y <= now) return x <= now ? 1 : -1
    return x - y
  })
}

const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })
const timeFormat = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })

export function schedule(date: string) {
  const instant = new Date(date)
  return dateFormat.format(instant) + ' · ' + timeFormat.format(instant) + ' WIB'
}

export function locationName(venue: string, city: string) {
  return venue.endsWith(city) ? venue : venue + ', ' + city
}
