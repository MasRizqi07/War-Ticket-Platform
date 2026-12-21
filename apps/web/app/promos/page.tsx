import Link from 'next/link'
import { PageShell } from '@/components/layout/page-shell'
import { InlineAlert } from '@/components/feedback/inline-alert'
import { DesignBackdrop } from '@/components/ui/design-backdrop'
import { getViewer } from '@/lib/auth/viewer'
import { database, logger } from '@/lib/server/runtime'
import { activePromos } from '@/lib/queries/engagement'
import { formatIDR } from '@/lib/utils/format'
import { CopyCode, PromoForm } from './promo-form'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Promo tiket | War Ticket' }

async function readPromos() {
  try {
    return await activePromos(database())
  } catch {
    logger.warn('promos_read_failed')
    return null
  }
}

export default async function PromosPage() {
  const enabled = Boolean(process.env.DATABASE_URL)
  const promos = enabled ? await readPromos() : null
  const viewer = promos ? await getViewer() : null
  return (
    <PageShell eyebrow="Promo" title="Potongan harga tiket">
      <div className="relative mb-6 overflow-hidden rounded-xl p-6">
        <DesignBackdrop group="war_ticket_promos_exclusive_deals" index={0} imageClassName="opacity-30" overlayClassName="bg-black/80" />
        <p className="relative z-10">Periksa batas belanja, sisa kuota, dan tanggal berakhir sebelum memesan.</p>
      </div>
      {!enabled ? (
        <InlineAlert>Daftar promo belum terhubung. <Link href="/concerts" className="text-link">Lihat jadwal konser</Link></InlineAlert>
      ) : !promos ? (
        <InlineAlert variant="error">Promo gagal dimuat. <a href="/promos" className="text-link">Coba lagi</a></InlineAlert>
      ) : (
        <>
          {viewer ? <PromoForm /> : <Link className="text-link" href="/login?callbackUrl=/promos">Masuk untuk memeriksa kode promo</Link>}
          {!promos.length && <p className="mt-6 text-muted-foreground">Belum ada promo aktif.</p>}
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {promos.map(promo => (
              <li key={promo.code} className="min-w-0 rounded-xl border bg-card p-6 [overflow-wrap:anywhere]">
                <h2 className="font-display text-3xl">{promo.title}</h2>
                <div className="my-3 flex flex-wrap items-center gap-3">
                  <code className="select-all text-war-gold">{promo.code}</code>
                  <CopyCode code={promo.code} />
                </div>
                <p>Diskon {promo.discount_type === 'FIXED' ? formatIDR(promo.discount_value) : promo.discount_value + '%'}
                  {promo.max_discount != null && ' hingga ' + formatIDR(promo.max_discount)}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">Minimal belanja {formatIDR(promo.minimum_spend)} · Sisa kuota {promo.remaining_quota}</p>
                <p className="text-sm text-muted-foreground">Berlaku hingga {promo.ends_at.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </PageShell>
  )
}
