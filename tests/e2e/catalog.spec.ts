import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

for (const path of ['/community', '/promos']) {
  test(path + ' explains unavailable services without sending requests in demo mode', async ({ page }) => {
    test.skip(process.env.WT_DEMO_TEST !== '1', 'Requires local demo')
    const requests: string[] = []
    page.on('request', request => {
      if (request.url().includes('/api' + path)) requests.push(request.url())
    })
    await page.goto(path, { waitUntil: 'networkidle' })
    await expect(page.getByText(/belum terhubung/)).toBeVisible()
    await expect(page.locator('main form')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Lihat jadwal konser' })).toHaveAttribute('href', '/concerts')
    expect(requests).toEqual([])
  })
}

test('public navigation and demo cards lead to their stated destinations', async ({ page }, testInfo) => {
  test.skip(process.env.WT_DEMO_TEST !== '1', 'Checks local demo destinations')
  test.setTimeout(120_000)
  const mobile = testInfo.project.name === 'mobile-chromium'
  const visited: string[] = []
  for (const source of ['/', '/concerts', '/organizer/events']) {
    await page.goto(source, { waitUntil: 'networkidle' })
    const links = page.locator(source === '/' ? 'header a:visible, main a:visible, footer a:visible' : 'main a:visible')
    const paths = await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')!))
    for (const href of paths) {
      if (href === '/') continue
      await links.and(page.locator('a[href="' + href + '"]')).first().click()
      await expect(page).toHaveURL(url => url.pathname === href)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      visited.push(href)
      await page.goto(source)
    }
  }
  await page.goto('/concerts/coldplay-2026', { waitUntil: 'networkidle' })
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(results.violations.map(v => v.id)).toEqual([])
  await page.getByRole('link', { name: 'War Ticket, beranda' }).click()
  await expect(page).toHaveURL('/')
  const trigger = page.getByRole('button', { name: mobile ? 'Menu' : 'Portal' })
  await trigger.click()
  const menu = page.getByRole('dialog').locator('a:visible')
  const destinations = await menu.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')!))
  expect(destinations).toContain('/organizer')
  for (const href of destinations) {
    await menu.and(page.locator('a[href="' + href + '"]')).click()
    await expect(page).toHaveURL(url => url.pathname === href)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    visited.push(href)
    await trigger.click()
  }
  console.log('Visited', visited.join(' '))
})

test('search, filters, reset and concert detail', async ({ page }) => {
  test.skip(process.env.WT_DEMO_TEST !== '1', 'Uses the bundled example concerts')
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', event => {
    if (event.type() === 'error') errors.push(event.text())
  })
  await page.goto('/')
  await expect(page.getByText(/Mode demo/)).toBeVisible()
  await page.getByRole('searchbox').fill('Coldplay')
  await page.getByRole('button', { name: 'Cari konser' }).click()
  await expect(page.getByRole('heading', { name: '1 konser ditemukan' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Kota' }).selectOption('Bandung')
  await page.getByLabel('Genre').selectOption('rock')
  await page.getByLabel('Status tiket').selectOption('ended')
  await page.getByLabel('Urutkan').selectOption('price')
  await page.getByLabel('Minimum').fill('500000')
  await page.getByLabel('Maksimum').fill('100000')
  await page.getByRole('button', { name: 'Terapkan filter' }).click()
  await expect(page.getByText('Harga minimum melebihi harga maksimum.')).toBeVisible()
  await page.getByLabel('Maksimum').fill('600000')
  await page.getByRole('button', { name: 'Terapkan filter' }).click()
  await expect(page.getByText('0 konser ditemukan')).toBeVisible()
  await page.getByRole('button', { name: 'Hapus filter' }).click()
  await expect(page.getByText('6 konser ditemukan')).toBeVisible()
  await page.getByRole('link', { name: /Coldplay Live Jakarta/ }).click()
  await expect(page.getByRole('heading', { name: 'Kategori tiket' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Masuk antrean/ })).toHaveCount(0)
  await page.getByRole('link', { name: 'Semua konser' }).click()
  await expect(page.getByRole('searchbox')).toHaveValue('')
  expect(errors).toEqual([])
})

test('menu supports keyboard dismissal and restores focus', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const trigger = page.getByRole('button', { name: /^(Menu|Portal)$/ })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await dialog.getByRole('button', { name: 'Tutup' }).click()
  await expect(dialog).toBeHidden()
  await trigger.click()
  await dialog.getByRole('link', { name: 'Tiket saya' }).click()
  await expect(page).toHaveURL(/\/(my-tickets|login)/)
  await expect(dialog).toBeHidden()
})

test('newsletter keeps the email after failure and clears it on acceptance', async ({ page }) => {
  let accepted = false
  await page.route('**/api/newsletter', route => route.fulfill({
    status: accepted ? 202 : 503, json: { subscribed: accepted },
  }))
  await page.goto('/', { waitUntil: 'networkidle' })
  const email = page.getByLabel('Email untuk kabar konser')
  const submit = page.getByRole('button', { name: 'Berlangganan' })
  await submit.click()
  await expect(email).toBeFocused()
  await email.fill('test@example.org')
  await submit.click()
  await expect(page.getByText(/Email belum tersimpan/)).toBeVisible()
  await expect(email).toHaveValue('test@example.org')
  accepted = true
  await submit.click()
  await expect(page.getByText(/Email tersimpan/)).toBeVisible()
  await expect(email).toHaveValue('')
})

test('reflow at narrow widths and doubled text size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  for (const path of ['/', '/concerts']) {
    await page.goto(path, { waitUntil: 'networkidle' })
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
