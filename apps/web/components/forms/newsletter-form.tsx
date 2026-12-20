'use client'

import { useState } from 'react'
import { apiJson } from '@/lib/client/api'

export function NewsletterForm() {
  const [state, setState] = useState<'idle' | 'pending' | 'saved' | 'error'>('idle')
  const pending = state === 'pending'

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const email = new FormData(form).get('email')
    setState('pending')
    try {
      await apiJson('/api/newsletter', { method: 'POST', body: JSON.stringify({ email, consent: true }) })
      form.reset()
      setState('saved')
    } catch {
      setState('error')
    }
  }

  return (
    <form onSubmit={event => void submit(event)}>
      <label htmlFor="newsletter" className="font-semibold">Email untuk kabar konser</label>
      <div className="mt-3 flex flex-wrap gap-3">
        <input className="field flex-[1_1_14rem]" type="email" name="email" id="newsletter" autoComplete="email"
          onChange={() => setState('idle')} readOnly={pending} required maxLength={254} />
        <button className="text-link" disabled={pending}>{pending ? 'Menyimpan…' : 'Berlangganan'}</button>
      </div>
      <p role="status" className="mt-2 min-h-6 text-sm">
        {state === 'saved' && 'Email tersimpan. Langganan masih menunggu konfirmasi.'}
        {state === 'error' && 'Email belum tersimpan. Coba kirim lagi.'}
      </p>
    </form>
  )
}
