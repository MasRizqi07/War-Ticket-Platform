import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'
import { isSupabaseConfigured } from '@/lib/supabase/config'

const authenticatedPrefixes = [
  '/checkout',
  '/dashboard',
  '/elite/lounge',
  '/my-tickets',
  '/notifications',
  '/order-confirmation',
  '/payment',
  '/profile',
  '/waiting-room',
] as const

function startsWithAny(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request)

  const { pathname } = request.nextUrl

  if (isSupabaseConfigured()) {
    const needsAuthentication = startsWithAny(pathname, authenticatedPrefixes)
      || pathname.startsWith('/admin')
      || pathname.startsWith('/organizer')
      || pathname.startsWith('/scanner')

    if (needsAuthentication && !user) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.search = ''
      const selection = new URLSearchParams()
      if (pathname === '/waiting-room') {
        for (const key of ['eventId', 'tierId']) {
          const value = request.nextUrl.searchParams.get(key)
          if (value) selection.set(key, value)
        }
      }
      url.searchParams.set('callbackUrl', selection.size ? pathname + '?' + selection.toString() : pathname)
      return Response.redirect(url)
    }

  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
