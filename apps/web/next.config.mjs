/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@war-ticket/config',
    '@war-ticket/contracts',
    '@war-ticket/database',
    '@war-ticket/domain',
    '@war-ticket/observability',
    '@war-ticket/payments',
    '@war-ticket/redis',
  ],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(self)',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
      {
        source: '/scanner',
        headers: [
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), payment=(self)' },
        ],
      },
      {
        source: '/:section(admin|organizer|scanner|dashboard|profile|my-tickets|checkout|waiting-room|payment|order-confirmation|notifications|reset-password|forgot-password|auth|api)/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]
  },
}

export default nextConfig
