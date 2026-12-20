import Image from 'next/image'
import { genres, locationName, schedule } from '@/lib/catalog'
import type { ConcertRow } from '@/lib/types/database'
import { designAssetByPath } from '@/lib/assets/design-assets'

export function ConcertHero({ concert }: { concert: ConcertRow }) {
  const { image_url, artist, title, category, venue, city, date } = concert
  return (
    <section className="grid items-center gap-6 md:grid-cols-2">
      {image_url && <div className="relative aspect-[16/10]">
        <Image src={designAssetByPath[image_url]?.heroSrc ?? image_url} alt="" fill sizes="(min-width:768px) 50vw, 100vw"
          loading="eager" fetchPriority="high" className="rounded-lg object-cover" />
      </div>}
      <div>
        <h1 className="font-display text-5xl leading-none lg:text-7xl">{title}</h1>
        <p className="mt-3 text-lg text-war-gold-bright">{artist} · {genres[category]}</p>
        <time dateTime={date} className="mt-5 block">{schedule(date)}</time>
        <p className="mt-2">{locationName(venue, city)}</p>
      </div>
    </section>
  )
}
