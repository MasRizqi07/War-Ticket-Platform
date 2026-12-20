import type { Listing } from '@/lib/catalog'
import { ConcertCard } from './concert-card'

export function ConcertGrid({ items }: { items: Listing[] }) {
  return (
    <ul aria-label="Daftar konser" className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map(item => <li key={item.concert.id}><ConcertCard item={item} /></li>)}
    </ul>
  )
}
