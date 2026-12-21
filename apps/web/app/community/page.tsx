import Link from 'next/link'
import { PageShell } from '@/components/layout/page-shell'
import { InlineAlert } from '@/components/feedback/inline-alert'
import { getViewer } from '@/lib/auth/viewer'
import { database, logger } from '@/lib/server/runtime'
import { visibleMessages } from '@/lib/queries/engagement'
import { CommunityControls } from './controls'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Komunitas konser | War Ticket' }

async function readMessages() {
  try {
    return await visibleMessages(database())
  } catch {
    logger.warn('community_read_failed')
    return null
  }
}

export default async function CommunityPage() {
  const enabled = Boolean(process.env.DATABASE_URL)
  const messages = enabled ? await readMessages() : null
  const viewer = messages ? await getViewer() : null
  return (
    <PageShell eyebrow="Komunitas" title="Obrolan konser" description="Bahas jadwal, akses ke lokasi, dan pengalaman menonton. Jaga kerahasiaan kode tiket dan data pribadi.">
      {!enabled ? (
        <InlineAlert>Obrolan belum terhubung. <Link className="text-link" href="/concerts">Lihat jadwal konser</Link></InlineAlert>
      ) : !messages ? (
        <InlineAlert variant="error">Pesan gagal dimuat. <a className="text-link" href="/community">Coba lagi</a></InlineAlert>
      ) : (
        <div className="max-w-3xl">
          <CommunityControls signedIn={Boolean(viewer)} />
          <h2 className="mt-10 font-display text-3xl">Pesan terbaru</h2>
          {!messages.length && <p className="mt-4 text-muted-foreground">Belum ada pesan.</p>}
          <ol className="divide-y divide-white/15">
            {messages.map(message => (
              <li key={message.id} className="py-5 [overflow-wrap:anywhere]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong className="text-war-gold">{message.author}</strong>
                  <time className="text-xs text-muted-foreground" dateTime={message.created_at.toISOString()}>
                    {message.created_at.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB
                  </time>
                </div>
                <p className="mt-2">{message.body}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </PageShell>
  )
}
