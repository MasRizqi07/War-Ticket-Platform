import Image from 'next/image'
import Link from 'next/link'
import { genres, locationName, schedule, statuses, type Listing } from '@/lib/catalog'
import { formatIDR } from '@/lib/utils/format'

export function ConcertCard({ item }: { item: Listing }) {
  const { concert, status, price } = item
  return (
    <Link href={'/concerts/' + encodeURIComponent(concert.id)}
      className="group flex h-full flex-col rounded-lg bg-card [overflow-wrap:anywhere] hover:ring-2 hover:ring-war-gold">
      {concert.image_url && <div className="relative aspect-[16/10]">
        <Image alt="" fill src={concert.image_url} sizes="(min-width:1280px) 285px, (min-width:640px) 45vw, 100vw" className="rounded-t-lg object-cover" />
      </div>}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-sm text-muted-foreground">{genres[concert.category]} · {concert.artist}</p>
        <h3 className="font-display text-3xl leading-tight group-hover:underline">{concert.title}</h3>
        <time dateTime={concert.date} className="text-sm">{schedule(concert.date)}</time>
        <p className="mb-3 text-sm text-muted-foreground">{locationName(concert.venue, concert.city)}</p>
        <div className="mt-auto border-t border-dashed border-muted-foreground pt-4 text-sm font-semibold">
          {statuses[status]}
          {price !== null && <p className="mt-1 text-war-gold-bright">Mulai {formatIDR(price)}</p>}
        </div>
      </div>
    </Link>
  )
}
