import { expect, test } from '@playwright/test'

test('Izin kamera hanya di pemindai dan halaman privat tidak diindeks', async ({ request }) => {
  const scanner = await request.get('/scanner', { maxRedirects: 0 })
  expect(scanner.headers()['permissions-policy']).toContain('camera=(self)')
  expect(scanner.headers()['x-robots-tag']).toContain('noindex')
  const catalog = await request.get('/help')
  expect(catalog.headers()['permissions-policy']).toContain('camera=()')
  expect(catalog.headers()['x-robots-tag']).toBeUndefined()
  const robots = await request.get('/robots.txt')
  expect(await robots.text()).toContain('Disallow: /')
})
