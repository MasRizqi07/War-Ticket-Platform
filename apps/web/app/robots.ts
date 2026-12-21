import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const origin = process.env.NEXT_PUBLIC_APP_URL
  if (!origin?.startsWith('https://') || process.env.VERCEL_ENV === 'preview') {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: { userAgent: '*', disallow: [
      '/api/', '/auth/', '/admin', '/organizer', '/scanner', '/dashboard', '/profile',
      '/my-tickets', '/checkout', '/waiting-room', '/payment', '/order-confirmation',
      '/notifications', '/reset-password', '/forgot-password',
    ] },
    sitemap: new URL('/sitemap.xml', origin).href,
  }
}
