import Link from 'next/link'
import { NewsletterForm } from '@/components/forms/newsletter-form'

const links = [
  ['/elite/lounge', 'Vanguard Lounge'], ['/partner', 'Mitra'],
  ['/organizer/events/new', 'Buat konser'], ['/organizer/seating-analytics', 'Analisis kursi'],
  ['/admin/security', 'Keamanan admin'], ['/help', 'Bantuan'],
  ['/legal/terms', 'Syarat dan ketentuan'], ['/legal/privacy', 'Privasi'], ['/legal/refund', 'Pengembalian dana'],
] as const

export function SiteFooter() {
  return (
    <footer className="mt-8 border-t bg-surface-lowest">
      <div className="container-shell grid gap-8 py-10 lg:grid-cols-2">
        <NewsletterForm />
        <nav aria-label="Tautan lainnya" className="flex flex-wrap content-start gap-x-6 text-sm">
          {links.map(([href, label]) => <Link key={href} className="flex min-h-11 items-center hover:underline" href={href}>{label}</Link>)}
        </nav>
      </div>
    </footer>
  )
}
