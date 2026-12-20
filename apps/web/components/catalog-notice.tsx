import { isSupabaseConfigured } from '@/lib/supabase/config'
import { ReloadButton } from './reload-button'

export function CatalogNotice({ failed = false }: { failed?: boolean }) {
  if (failed) return (
    <div role="alert">
      <p>Jadwal konser gagal dimuat. Periksa koneksi lalu coba lagi.</p>
      <ReloadButton />
    </div>
  )
  if (isSupabaseConfigured()) return null
  return <p className="mb-5 text-sm text-war-gold-bright">Mode demo. Jadwal dan harga ini hanya contoh. Pembelian tiket dinonaktifkan.</p>
}
