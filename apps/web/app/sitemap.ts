import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.NEXT_PUBLIC_APP_URL
  if (!origin?.startsWith('https://') || process.env.VERCEL_ENV === 'preview') return []
  return ['/', '/concerts', '/help'].map(path => ({ url: new URL(path, origin).href }))
}
