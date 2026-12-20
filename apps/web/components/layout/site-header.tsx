'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef } from 'react'
import { logout } from '@/app/actions/auth'
import type { Viewer } from '@/lib/auth/authorization'

const main = [
  ['/concerts', 'Konser'], ['/promos', 'Promo'], ['/elite', 'Elite'],
  ['/community', 'Komunitas'], ['/help', 'Bantuan'],
] as const

const portals = [
  ['/my-tickets', 'Tiket saya'], ['/notifications', 'Notifikasi'], ['/dashboard', 'Akun'],
  ['/organizer', 'Promotor'], ['/scanner', 'Pindai tiket'], ['/admin', 'Admin'],
] as const

export function SiteHeader({ viewer }: { viewer: Viewer | null }) {
  const path = usePathname()
  const dialog = useRef<HTMLDialogElement>(null)
  const link = ([href, label]: readonly [string,string]) => (
    <Link href={href} key={href} onClick={() => dialog.current?.close()}
      aria-current={path === href || path.startsWith(href + '/') ? 'page' : undefined}
      className="flex min-h-11 items-center hover:underline aria-[current]:text-war-gold aria-[current]:underline underline-offset-4">
      {label}
    </Link>
  )
  return (
    <header className="border-b bg-background">
      <div className="container-shell flex min-h-(--header-height) flex-wrap items-center justify-between gap-3 py-2 text-sm font-semibold">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-display text-3xl hover:underline" aria-label="War Ticket, beranda">
          <span className="rounded border border-war-gold p-1 text-xl leading-none text-war-gold">WT</span> War Ticket
        </Link>
        <nav aria-label="Navigasi utama" className="hidden gap-7 lg:flex">{main.map(link)}</nav>
        <div className="flex flex-wrap items-center gap-4">
          <button className="text-link" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
            <span className="lg:hidden">Menu</span><span className="hidden lg:inline">Portal</span>
          </button>
          {viewer ? <form action={logout}><button className="text-link">Keluar</button></form> : link(['/login', 'Masuk'])}
        </div>
      </div>
      <dialog ref={dialog} aria-labelledby="nav-title"
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(24rem,92vw)] rounded-lg border bg-card px-6 py-4 text-foreground backdrop:bg-black/75">
        <div className="flex items-center justify-between gap-3">
          <h2 id="nav-title" className="font-display text-3xl">Menu</h2>
          <button type="button" className="text-link" onClick={() => dialog.current?.close()}>Tutup</button>
        </div>
        <nav aria-label="Jelajahi" className="border-b py-2 lg:hidden">{main.map(link)}</nav>
        <nav aria-label="Portal" className="pt-2">{portals.map(link)}</nav>
      </dialog>
    </header>
  )
}
