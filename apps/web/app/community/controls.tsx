'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { InlineAlert } from '@/components/feedback/inline-alert'
import { apiJson } from '@/lib/client/api'

export function CommunityControls({ signedIn }: { signedIn: boolean }) {
  const router = useRouter()
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden && !sending) router.refresh()
    }, 15000)
    return () => clearInterval(timer)
  }, [router, sending])

  if (!signedIn) return <Link className="text-link" href="/login?callbackUrl=/community">Masuk untuk mengirim pesan</Link>

  async function send(event: React.FormEvent) {
    event.preventDefault()
    if (sending || !body.trim()) return
    setSending(true)
    setError('')
    try {
      await apiJson('/api/community/messages', { method: 'POST', body: JSON.stringify({ body }) })
      setBody('')
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pesan gagal dikirim.')
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={event => void send(event)} className="space-y-3">
      <label htmlFor="message">Pesan Anda</label>
      <textarea id="message" required disabled={sending} maxLength={500} rows={3} value={body}
        onChange={event => setBody(event.target.value)} className="w-full rounded-lg border bg-card p-3" />
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{body.length}/500</span>
        <Button disabled={sending || !body.trim()}>{sending ? 'Mengirim…' : 'Kirim pesan'}</Button>
      </div>
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
    </form>
  )
}
