import { cache } from 'react'
import { createPublicClient } from '@/lib/supabase/server'
import type { ConcertWithTiers } from '@/lib/types/database'
import { concerts } from '@/lib/data/concerts'
import { isSupabaseConfigured } from '@/lib/supabase/config'

function demoConcerts(): ConcertWithTiers[] {
  return concerts.map(c => ({
    ...c, image_url: c.imageUrl ?? null, description: null, tags: c.tags ?? [],
    is_featured: true, created_at: c.date, updated_at: c.date,
    ticket_tiers: (c.tiers ?? []).map((tier, sort_order) => ({
      ...tier, concert_id: c.id, perks: tier.perks ?? [], sort_order, created_at: c.date,
    })),
  }))
}

export async function getConcerts(): Promise<ConcertWithTiers[]> {
  if (!isSupabaseConfigured()) return demoConcerts()
  const { data, error } = await createPublicClient().from('concerts')
    .select('*, ticket_tiers(*)').order('date').order('id')
  if (error) throw new Error('Jadwal konser gagal dimuat. Coba lagi.')
  return data
}

export async function getFeaturedConcerts(now: number): Promise<ConcertWithTiers[]> {
  if (!isSupabaseConfigured()) return demoConcerts().slice(0, 4)
  const { data, error } = await createPublicClient().from('concerts')
    .select('*, ticket_tiers(*)').eq('is_featured', true)
    .gt('date', new Date(now).toISOString()).order('date').order('id').limit(4)
  if (error) throw new Error('Konser pilihan gagal dimuat. Coba lagi.')
  return data
}

export const getConcertById = cache(async (id: string): Promise<ConcertWithTiers | null> => {
  if (!isSupabaseConfigured()) return demoConcerts().find(c => c.id === id) ?? null
  const { data, error } = await createPublicClient().from('concerts')
    .select('*, ticket_tiers(*)').eq('id', id).maybeSingle()
  if (error?.code === '22P02') return null
  if (error) throw new Error('Detail konser gagal dimuat. Coba lagi.')
  return data
})
