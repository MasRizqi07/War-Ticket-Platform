import type { SalesInventoryResponse } from '@war-ticket/contracts'
import { cn } from '@/lib/utils'
import { formatIDR } from '@/lib/utils/format'

interface SeatMapProps {
  readonly seats: SalesInventoryResponse['seats']
  readonly selectedSeats: ReadonlySet<string>
  readonly selectedCount: number
  readonly onToggle: (seatId: string) => void
}

export function SeatMap({ seats, selectedSeats, selectedCount, onToggle }: SeatMapProps) {
  if (seats.length === 0) return <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-muted-foreground">Event ini tidak menyediakan kursi bernomor.</p>
  const rows = new Map<string, Array<(typeof seats)[number]>>()
  for (const seat of seats) {
    const label = seat.section + ' · Baris ' + seat.row
    const row = rows.get(label)
    if (row) row.push(seat)
    else rows.set(label, [seat])
  }
  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-6">
      <div className="mx-auto mb-8 max-w-lg rounded-t-[50%] border-t-4 border-war-gold/70 bg-war-gold/8 py-3 text-center text-[10px] font-bold uppercase tracking-[0.35em] text-war-gold">Panggung</div>
      {[...rows].map(([label, row]) => (
        <fieldset key={label} className="mb-5 min-w-0">
          <legend className="mb-2 text-sm font-semibold">{label}</legend>
          <div className="flex flex-wrap gap-2">
        {row.map((seat) => {
          const selected = selectedSeats.has(seat.id)
          return (
            <button
              key={seat.id}
              type="button"
              disabled={!seat.available || (selectedCount >= 4 && !selected)}
              onClick={() => onToggle(seat.id)}
              aria-pressed={selected}
              aria-label={`${seat.section}, kursi ${seat.row}-${seat.number}, ${formatIDR(seat.price)}`}
              className={cn('min-h-11 min-w-11 rounded-lg border px-2 py-2 text-xs font-bold focus-visible:ring-2 focus-visible:ring-war-gold', selected ? 'border-war-gold bg-war-gold text-primary-foreground' : seat.available ? 'border-white/30 bg-white/5 text-foreground hover:border-war-gold disabled:opacity-60' : 'cursor-not-allowed border-white/10 bg-black/20 text-muted-foreground line-through')}
            >
              {seat.row}-{seat.number}
            </button>
          )
        })}
          </div>
        </fieldset>
      ))}
      <div className="mt-6 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {[['bg-white/5', 'Tersedia'], ['bg-war-gold', 'Dipilih'], ['bg-black/30', 'Tidak tersedia']].map(([color, label]) => <span key={label} className="flex items-center gap-2"><span className={`size-3 rounded-sm border border-white/10 ${color}`} />{label}</span>)}
      </div>
    </div>
  )
}
