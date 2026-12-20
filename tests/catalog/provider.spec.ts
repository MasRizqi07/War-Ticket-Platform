import { createServer } from 'node:http'
import { once } from 'node:events'
import { expect, test } from '@playwright/test'

test('provider failure, empty catalog, recovery and queue login', async ({ page }) => {
  const id = 'c921cff8-1fd7-4d97-b357-863e8f54ea55'
  const concert = {
    id, title: 'Konser uji', artist: 'Artis uji', venue: 'Gedung uji', city: 'Jakarta',
    date: new Date(Date.now() + 86400000).toISOString(), status: 'available', category: 'rock',
    ticket_tiers: [
      { id: 'a', name: 'A', price: 10000, capacity: 1, sold: 1, sort_order: 1 },
      { id: 'b', name: 'B', price: 20000, capacity: 1, sold: 0, sort_order: 2 },
    ],
  }
  let state = 'error'
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1')
    response.setHeader('Content-Type', 'application/json')
    if (url.pathname !== '/rest/v1/concerts' || request.method !== 'GET') {
      response.writeHead(404).end('{}')
    } else if (state === 'error') {
      response.writeHead(400).end(JSON.stringify({ code: 'TEST', message: 'fixture unavailable' }))
    } else {
      const rows = state === 'empty' ? [] : [concert]
      response.end(JSON.stringify(request.headers.accept?.includes('vnd.pgrst.object') ? rows[0] : rows))
    }
  })
  server.listen(45491, '127.0.0.1')
  await once(server, 'listening')
  try {
    await page.goto('/concerts')
    await expect(page.getByText(/Jadwal konser gagal/)).toBeVisible()
    await expect(page.getByText(/Mode demo/)).toHaveCount(0)
    state = 'empty'
    await page.getByRole('button', { name: 'Muat ulang' }).click()
    await expect(page.getByText(/Belum ada jadwal/)).toBeVisible()
    state = 'active'
    await page.goto('/')
    await expect(page.getByText(/Mulai Rp\s*20.000/)).toBeVisible()
    await page.getByRole('link', { name: /Konser uji/ }).click()
    await expect(page.getByText('Tiket habis')).toBeVisible()
    await page.route('**/api/events/*/subscribe', route => route.fulfill({ json: { subscribed: route.request().method() === 'POST' } }))
    await page.getByRole('button', { name: 'Ikuti konser' }).click()
    await page.getByRole('button', { name: 'Berhenti mengikuti' }).click()
    await expect(page.getByRole('button', { name: 'Ikuti konser' })).toBeVisible()
    await page.getByRole('link', { name: 'Masuk antrean' }).click()
    await expect(page).toHaveURL(url => url.pathname === '/login' && url.searchParams.get('callbackUrl') === '/waiting-room?eventId=' + id)
    concert.status = 'soldout'
    await page.goto('/concerts/' + id)
    await expect(page.getByText('Habis', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Masuk antrean' })).toHaveCount(0)
  } finally {
    server.close()
    server.closeAllConnections()
  }
})
