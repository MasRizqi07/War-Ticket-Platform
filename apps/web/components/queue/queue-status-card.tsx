import type { QueueStatusResponse } from '@war-ticket/contracts'

const messages = {
  PRE_QUEUE: 'Menunggu penjualan dibuka',
  WAITING: 'Menunggu giliran',
  PAUSED: 'Penjualan dijeda',
  ADMITTED: 'Giliranmu tiba',
  CONSUMED: 'Akses sudah digunakan',
  EXPIRED: 'Waktu masuk sudah habis',
}

export function QueueStatusCard({ queue }: { queue: QueueStatusResponse }) {
  const { state, position, estimatedWaitSeconds } = queue
  return (
    <section className="my-6 border-y border-dashed border-muted-foreground py-6" aria-live="polite">
      <h2 className="font-display text-4xl text-war-gold">{messages[state]}</h2>
      {state === 'WAITING' && position !== null && <p className="mt-3">Posisi antrean {position.toLocaleString('id-ID')}</p>}
      {state === 'WAITING' && estimatedWaitSeconds !== null && <p className="mt-2">Perkiraan waktu tunggu {Math.ceil(estimatedWaitSeconds / 60)} menit</p>}
    </section>
  )
}
