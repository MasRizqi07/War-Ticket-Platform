'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { InlineAlert } from '@/components/feedback/inline-alert'
import { apiJson } from '@/lib/client/api'
import { formatIDR } from '@/lib/utils/format'
import { toast } from 'sonner'

export function CopyCode({ code }: { code: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      toast.success('Kode disalin')
    } catch {
      toast.error('Pilih teks kode untuk menyalinnya secara manual.')
    }
  }
  return <Button variant="outline" aria-label={'Salin kode ' + code} onClick={() => void copy()}>Salin kode</Button>
}

interface Quote {
  discount: number
  totalAfterDiscount: number
  remainingQuota: number
}

export function PromoForm() {
  const [quote, setQuote] = useState<Quote | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function validate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    setPending(true)
    setQuote(null)
    setError('')
    try {
      setQuote(await apiJson('/api/promos/validate', {
        method: 'POST',
        body: JSON.stringify({ code: form.get('code'), subtotal: Number(form.get('subtotal')) }),
      }) as Quote)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Kode tidak dapat diperiksa.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={event => void validate(event)} onChange={() => { setQuote(null); setError('') }} className="space-y-4">
      <fieldset disabled={pending} className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <label>Kode promo
          <input required name="code" minLength={3} maxLength={32} className="mt-2 w-full rounded-lg border bg-card p-3 uppercase" />
        </label>
        <label>Subtotal tiket (Rp)
          <input required name="subtotal" type="number" min={1} className="mt-2 w-full rounded-lg border bg-card p-3" />
        </label>
        <Button className="h-12">{pending ? 'Memeriksa…' : 'Cek diskon'}</Button>
      </fieldset>
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      {quote && <InlineAlert variant="success">Diskon {formatIDR(quote.discount)}. Perkiraan total {formatIDR(quote.totalAfterDiscount)}. Sisa kuota {quote.remainingQuota}.</InlineAlert>}
    </form>
  )
}
