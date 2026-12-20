import { describe, expect, it, vi } from 'vitest'
import { findListings, listing, parseFilters, schedule } from './catalog'
import { getConcerts, getConcertById, getFeaturedConcerts } from './queries/concerts'
import { isSupabaseConfigured } from './supabase/config'
import { createPublicClient } from './supabase/server'

vi.mock('./supabase/config', () => ({ isSupabaseConfigured: vi.fn(() => false) }))
vi.mock('./supabase/server', () => ({ createPublicClient: vi.fn() }))

const examples = await getConcerts()
const concert = examples[0]!
const now = Date.parse(concert.date) - 1

describe('concert listings', () => {
  it('excludes exhausted categories from starting prices', () => {
    const tiers = concert.ticket_tiers.map(t => t.price === 750000 ? { ...t, sold: t.capacity } : t)
    const item = { ...concert, ticket_tiers: tiers }
    expect(listing(item, now).price).toBe(1200000)
    expect(findListings([item], parseFilters({ maxPrice: '750000' }), now)).toHaveLength(0)
    expect(findListings([item], parseFilters({ minPrice: '1200000', maxPrice: '1200000' }), now)).toHaveLength(1)
  })

  it('closes at the scheduled start, regardless of stock', () => {
    expect(listing(concert, now + 1)).toMatchObject({ status: 'ended', open: false, price: null })
  })

  it('distinguishes no tiers, exhausted tiers and closed sales', () => {
    expect(listing({ ...concert, ticket_tiers: [] }, now).status).toBe('pending')
    expect(listing({ ...concert, ticket_tiers: concert.ticket_tiers.map(t => ({ ...t, sold: t.capacity })) }, now).status).toBe('soldout')
    expect(listing({ ...concert, status: 'soldout' }, now).price).toBeNull()
  })

  it('combines filters, ignoring repeated fields and unknown categories', () => {
    const filters = parseFilters({ q: '  BUNG Karno ', city: 'Jakarta', category: 'constructor', status: ['available','soldout'] })
    expect(findListings(examples, filters, now).map(i => i.concert.id)).toEqual([concert.id])
    expect(parseFilters({ minPrice: '2', maxPrice: '1' }).error).toBeTruthy()
    expect(parseFilters({ minPrice: 'Infinity' }).error).toBeTruthy()
  })

  it('sorts available prices before missing prices without mutating input', () => {
    const rows = findListings(examples, parseFilters({ sort: 'price' }), 0)
    expect(rows[0]?.price).toBe(250000)
    expect(rows.at(-1)?.price).toBeNull()
    expect(examples[0]).toBe(concert)
  })

  it('renders midnight rollover consistently in WIB', () => {
    expect(schedule('2026-05-20T19:00:00Z')).toBe('21 Mei 2026 · 02.00 WIB')
  })
})

describe('configured catalog', () => {
  function respond(error: unknown) {
    vi.mocked(isSupabaseConfigured).mockReturnValue(true)
    const query = {
      from: () => query, select: () => query, order: () => query, eq: () => query, gt: () => query,
      limit: () => query, maybeSingle: () => ({ data: null, error }), data: [], error,
    }
    vi.mocked(createPublicClient).mockReturnValue(query as unknown as ReturnType<typeof createPublicClient>)
  }

  it('preserves empty responses even when a demo ID matches', async () => {
    respond(null)
    expect(await getConcerts()).toEqual([])
    expect(await getFeaturedConcerts(now)).toEqual([])
    expect(await getConcertById(concert.id)).toBeNull()
  })

  it('does not replace provider failures with examples', async () => {
    respond({ code: 'unavailable' })
    await expect(getConcerts()).rejects.toThrow('Jadwal')
    await expect(getFeaturedConcerts(now)).rejects.toThrow('pilihan')
    await expect(getConcertById(concert.id)).rejects.toThrow('Detail')
  })
})
