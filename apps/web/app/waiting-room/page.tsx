'use client'

import Link from 'next/link'
import { use, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { queueStatusResponseSchema, uuidSchema, type QueueStatusResponse } from '@war-ticket/contracts'
import { z } from 'zod'
import { CheckoutProgress } from '@/components/checkout/checkout-progress'
import { PageShell } from '@/components/layout/page-shell'
import { QueueStatusCard } from '@/components/queue/queue-status-card'
import { ReloadButton } from '@/components/reload-button'
import { ApiClientError, apiJson } from '@/lib/client/api'

const sessionSchema = z.object({ id: uuidSchema, title: z.string() })

export default function WaitingRoom({ searchParams }: { searchParams: Promise<{ eventId?: string }> }) {
  const { eventId } = use(searchParams)
  return <Session key={eventId} eventId={eventId} />
}

function Session({ eventId }: { eventId: string | undefined }) {
  const router = useRouter()
  const [queue, setQueue] = useState<QueueStatusResponse | null>(null)
  const [title, setTitle] = useState('Ruang antrean')
  const [error, setError] = useState<string | null>(null)
  const valid = uuidSchema.safeParse(eventId).success

  useEffect(() => {
    if (!eventId || !valid) return
    const controller = new AbortController()
    const { signal } = controller
    let timer: ReturnType<typeof setTimeout> | undefined
    let sessionId: string
    const update = async (join: boolean): Promise<void> => {
      try {
        if (join) {
          const session = sessionSchema.parse(await apiJson('/api/v1/events/' + eventId + '/active-sales-session', { signal }))
          if (signal.aborted) return
          setTitle(session.title)
          sessionId = session.id
        }
        const response = await apiJson('/api/v1/sales-sessions/' + sessionId + '/queue', { method: join ? 'POST' : 'GET', signal })
        if (signal.aborted) return
        const next = queueStatusResponseSchema.parse(response)
        if (next.salesSessionId !== sessionId) throw new Error('Sesi antrean berubah.')
        setQueue(next)
        setError(null)
        if (next.state === 'ADMITTED' && next.admissionToken) {
          sessionStorage.setItem('admission:' + sessionId, next.admissionToken)
          router.replace('/checkout/select?' + new URLSearchParams({ eventId, salesSessionId: sessionId }).toString())
          return
        }
        if (next.state === 'ADMITTED' && !join) {
          setError('Akses ke pemilihan tiket belum tersedia. Muat ulang untuk memeriksa giliranmu.')
          return
        }
        if (next.state !== 'EXPIRED' && next.state !== 'CONSUMED') {
          timer = setTimeout(() => void update(false), next.pollAfterMs)
        }
      } catch (cause) {
        if (signal.aborted) return
        if (cause instanceof ApiClientError && cause.status === 401) {
          router.replace('/login?callbackUrl=' + encodeURIComponent('/waiting-room?eventId=' + eventId))
          return
        }
        const retry = !join && (cause instanceof TypeError || (cause instanceof ApiClientError && cause.retryable))
        if (retry) {
          setError('Koneksi terputus. Kami akan memeriksa antrean lagi.')
          timer = setTimeout(() => void update(false), cause instanceof ApiClientError && cause.status === 429 ? 60000 : 10000)
        } else {
          setError(cause instanceof ApiClientError && cause.status === 403 ? 'Akun ini tidak memiliki akses ke sesi penjualan.' : 'Antrean belum tersedia. Periksa jadwal atau muat ulang.')
        }
      }
    }
    void update(true)
    return () => { controller.abort(); clearTimeout(timer) }
  }, [eventId, router, valid])

  return (
    <PageShell title={title} className="max-w-3xl">
      <CheckoutProgress current={1} />
      {!valid ? <p>Pilih konser untuk masuk antrean.</p> : <>
        {error && <div role="alert"><p>{error}</p><ReloadButton /></div>}
        {queue ? <QueueStatusCard queue={queue} /> : !error && <p role="status">Memeriksa sesi penjualan…</p>}
      </>}
      <Link href="/concerts" className="text-link">Lihat jadwal konser</Link>
    </PageShell>
  )
}
