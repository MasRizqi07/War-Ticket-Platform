import { expect, it, vi } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import { proxy } from './proxy'

vi.mock('./lib/supabase/config', () => ({ isSupabaseConfigured: () => true }))
vi.mock('./lib/supabase/middleware', () => ({ updateSession: () => ({ user: null, response: NextResponse.next() }) }))

it('preserves ticket selection across login without forwarding unrelated parameters', async () => {
  const response = await proxy(new NextRequest('https://example.org/waiting-room?eventId=a&tierId=b&other=ignored'))
  const url = new URL(response.headers.get('location')!)
  expect(url.pathname).toBe('/login')
  expect([...url.searchParams]).toEqual([['callbackUrl', '/waiting-room?eventId=a&tierId=b']])
})
