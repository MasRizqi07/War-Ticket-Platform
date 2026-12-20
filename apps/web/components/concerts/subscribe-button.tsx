'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { apiJson } from '@/lib/client/api'

export function SubscribeButton({ eventId }: { readonly eventId: string }) {
  const [subscribed, setSubscribed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const toggle = async (): Promise<void> => {
    setSubmitting(true)
    try {
      await apiJson(`/api/events/${eventId}/subscribe`, subscribed ? { method: 'DELETE' } : { method: 'POST', body: JSON.stringify({ channels: ['EMAIL'] }) })
      setSubscribed((current) => !current)
      toast.success(subscribed ? 'Kamu berhenti mengikuti konser ini.' : 'Kamu mengikuti konser ini.')
    } catch { toast.error('Pilihan belum tersimpan. Pastikan kamu sudah masuk, lalu coba lagi.') }
    finally { setSubmitting(false) }
  }
  return <button className="text-link disabled:opacity-60" disabled={submitting} onClick={() => void toggle()}>
    {submitting ? 'Menyimpan…' : subscribed ? 'Berhenti mengikuti' : 'Ikuti konser'}
  </button>
}
