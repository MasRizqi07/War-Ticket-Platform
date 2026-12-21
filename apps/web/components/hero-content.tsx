import Image from 'next/image'
import { getDesignAsset } from '@/lib/assets/design-assets'

export function HeroContent() {
  return (
    <section className="relative isolate bg-background">
      <Image src={getDesignAsset('war_ticket_landing_page', 0).heroSrc} alt="" fill
        sizes="100vw" fetchPriority="high" loading="eager" className="-z-20 object-cover object-center" />
      <div className="poster-shade absolute inset-0 -z-10" />
      <div className="container-shell py-14 sm:py-20 lg:py-24">
        <h1 className="font-display text-[clamp(min(3.5rem,17vw),9vw,8rem)] leading-[0.93]">
          Cari tiket<br /><span className="text-war-gold">konsermu</span>
        </h1>
        <form action="/concerts" role="search" className="mt-8 max-w-xl">
          <label htmlFor="artist" className="font-semibold">Artis, konser, tempat, atau kota</label>
          <div className="mt-3 flex flex-wrap gap-2">
            <input className="field flex-[1_1_14rem]" id="artist" name="q" type="search" maxLength={120} />
            <button className="gold-action grow sm:grow-0">Cari konser</button>
          </div>
        </form>
      </div>
    </section>
  )
}
