import type { TicketTier } from '@/lib/types/concert'
import { formatIDR } from '@/lib/utils/format'

export function TicketTierCard({ tier, open }: { tier: TicketTier; open: boolean }) {
  const remaining = Math.max(0, tier.remaining ?? tier.capacity - tier.sold)
  return (
    <article className="flex flex-col gap-4 rounded-lg bg-card p-6">
      <h3 className="font-display text-3xl">{tier.name}</h3>
      <p className="text-xl font-bold">{formatIDR(tier.price)}</p>
      {!!tier.perks?.length && <ul className="list-inside list-disc text-sm leading-7">{tier.perks.map(perk => <li key={perk}>{perk}</li>)}</ul>}
      {open && <div className="mt-auto border-t border-dashed border-muted-foreground pt-4">
        <p>{remaining ? remaining.toLocaleString('id-ID') + ' tiket tersisa' : 'Tiket habis'}</p>
      </div>}
    </article>
  )
}
