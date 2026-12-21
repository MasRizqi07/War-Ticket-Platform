import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'

test('Antrean, batas empat tiket, reservasi campuran dan penghapusan token', async ({ page }) => {
  test.skip(process.env.WT_DEMO_TEST !== '1', 'Hanya untuk server pengujian lokal')
  const eventId = randomUUID()
  const salesSessionId = randomUUID()
  const tier = randomUUID()
  const seat = randomUUID()
  const reservation = randomUUID()
  const token = randomUUID()
  const base = '**/api/v1/sales-sessions/' + salesSessionId
  const title = 'Konser uji'
  const expiresAt = new Date(Date.now() + 600000).toISOString()
  const calls: unknown[] = []
  const methods: string[] = []
  await page.route('**/api/v1/events/' + eventId + '/active-sales-session', route =>
    route.fulfill({ json: { id: salesSessionId, title } }))
  const entryId = randomUUID()
  await page.route(base + '/queue', route => {
    const method = route.request().method()
    methods.push(method)
    return route.fulfill({ json: {
      salesSessionId, entryId, position: null, estimatedWaitSeconds: null, pollAfterMs: 1000,
      state: 'ADMITTED', admissionToken: method === 'GET' ? token : undefined,
    } })
  })
  await page.route(base + '/inventory', route => route.fulfill({ json: {
    salesSessionId, event: { id: eventId, title, startsAt: expiresAt },
    ticketTypes: [{ id: tier, code: 'GA', name: 'Festival', mode: 'GENERAL_ADMISSION', price: 100000, available: 5 }],
    seats: [{ id: seat, ticketTypeId: randomUUID(), section: 'Tribun', row: 'A', number: '1', price: 150000, available: true }],
  } }))
  const held = { id: reservation, status: 'HELD', expiresAt, subtotal: 450000, serviceFee: 0, total: 450000, currency: 'IDR' }
  await page.route('**/api/reservations/' + reservation, route => route.fulfill({ json: {
    ...held, eventTitle: title, items: [
      { label: 'Festival', quantity: 3, unitPrice: 100000 },
      { label: 'Tribun A-1', quantity: 1, unitPrice: 150000 },
    ],
  } }))
  await page.route('**/api/v1/reservations', route => {
    calls.push(route.request().postDataJSON())
    return route.fulfill({ json: held })
  })
  await page.goto('/waiting-room?eventId=' + eventId)
  const plus = page.getByRole('button', { name: 'Tambah Festival' })
  await plus.click()
  await plus.click()
  await plus.click()
  const chair = page.getByRole('button', { name: /Tribun, kursi A-1/ })
  await chair.click()
  await expect(plus).toBeDisabled()
  await expect(chair).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Amankan tiket' }).click()
  await page.waitForURL('**/payment?reservationId=' + reservation)
  await expect(page.getByText('Tribun A-1 × 1')).toBeVisible()
  await expect(page.getByText('Festival × 3')).toBeVisible()
  expect(methods).toEqual(['POST', 'GET'])
  expect(calls).toEqual([{ salesSessionId, admissionToken: token, items: [
    { kind: 'GENERAL_ADMISSION', ticketTypeId: tier, quantity: 3 },
    { kind: 'ASSIGNED_SEAT', eventSeatIds: [seat] },
  ] }])
  expect(await page.evaluate(id => sessionStorage.getItem('admission:' + id), salesSessionId)).toBeNull()
})

test('Reservasi gagal dimuat menampilkan pilihan untuk mencoba lagi', async ({ page }) => {
  test.skip(process.env.WT_DEMO_TEST !== '1', 'Hanya untuk server pengujian lokal')
  const id = randomUUID()
  await page.route('**/api/reservations/' + id, route => route.fulfill({ status: 503, json: {} }))
  await page.goto('/payment?reservationId=' + id)
  await expect(page.getByRole('alert').filter({ hasText: 'Reservasi gagal dimuat' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Muat ulang' })).toBeVisible()
  await expect(page.getByText('Memuat reservasi…')).toHaveCount(0)
})
