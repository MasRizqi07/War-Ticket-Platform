import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { FINALIZE_HOLD_SCRIPT } from '../lib/serverless-ticketing/scripts'
import { randomBytes, randomUUID } from 'node:crypto'
import { BuyerRepository, CatalogRepository, CheckoutRepository, createDatabaseClient, EnvelopeCipher, InventoryRepository, MaintenanceRepository, PaymentRepository } from '@war-ticket/database'
import { createRedisClient, QueueService } from '@war-ticket/redis'
import { issueTicketQrToken, verifyTicketQrToken } from '../lib/tickets/qr-token'
import { publishedConcerts } from '../lib/queries/published'
import { parseFilters } from '../lib/catalog'
import { activePromos, postMessage, visibleMessages } from '../lib/queries/engagement'

async function verify(name: string) {
  assert.match(name, /^wtqa_[a-f0-9]{12}$/)
  const sql = createDatabaseClient('postgres://postgres:postgres@127.0.0.1:54322/' + name)
  const redis = createRedisClient('redis://127.0.0.1:16379/14')
  const cipher = new EnvelopeCipher(randomBytes(32).toString('hex'))
  const inventory = new InventoryRepository(sql)
  const catalog = new CatalogRepository(sql)
  const queue = new QueueService(redis, { signingSecret: randomBytes(32).toString('hex') })
  const users = Array.from({ length: 32 }, () => randomUUID())
  const userId = users[0]!
  const salesSessionId = randomUUID()
  try {
    const [fixture] = await sql<{ event_id: string; tenant_id: string; id: string }[]>`
      select event_id, tenant_id, id from ticketing.sales_sessions where name = 'Public On-sale' and status = 'DRAFT'
    `
    assert(fixture)
    await sql`insert into auth.users ${sql(users.map(id => ({ id })), 'id')}`
    const messages = await Promise.allSettled(Array.from({ length: 10 }, (_, i) =>
      postMessage(sql, userId, 'Pesan uji ' + i)))
    assert.equal(messages.filter(m => m.status === 'fulfilled').length, 5)
    for (const m of messages) {
      if (m.status === 'rejected') {
        const error: unknown = m.reason
        assert(error instanceof Error && 'code' in error && error.code === 'RATE_LIMITED')
      }
    }
    await sql`update public.community_messages set moderation_status = 'HIDDEN'
      where id = (select max(id) from public.community_messages where user_id = ${userId})`
    assert.equal((await visibleMessages(sql)).filter(m => m.body.startsWith('Pesan uji ')).length, 4)
    await sql`insert into public.promo_campaigns
      (code, title, discount_type, discount_value, quota, starts_at, ends_at)
      values ('WTQA', 'Promo uji', 'PERCENT', 10, 1, now() - interval '1 day', now() + interval '1 day')`
    assert.equal((await activePromos(sql)).find(p => p.code === 'WTQA')?.remaining_quota, 1)
    await sql`update public.promo_campaigns set redeemed = 1 where code = 'WTQA'`
    assert.equal((await activePromos(sql)).some(p => p.code === 'WTQA'), false)
    console.log('PASS message concurrency, moderation, active and exhausted promos')
    await sql`update ticketing.sales_sessions set id = ${salesSessionId}, status = 'OPEN',
      sales_close_at = now() + interval '2 hours' where id = ${fixture.id}`
    await assert.rejects(catalog.assertSalesSessionEligible(salesSessionId, userId), { code: 'NOT_FOUND' })
    await sql`update ticketing.events set approval_status = 'PUBLISHED' where id = ${fixture.event_id}`
    await catalog.assertSalesSessionEligible(salesSessionId, userId)
    assert.equal((await catalog.getActiveSalesSession(fixture.event_id)).id, salesSessionId)
    const page = await publishedConcerts(sql, { page: 1, filters: parseFilters({ q: 'MALIQ', sort: 'price', maxPrice: '350000' }) })
    assert.equal(page.total, 1)
    assert.equal(page.concerts[0]?.id, fixture.event_id)
    assert.equal(page.concerts[0]?.ticket_tiers.length, 2)
    assert.equal((await publishedConcerts(sql, { page: 2 })).concerts.length, 0)
    assert.equal((await publishedConcerts(sql, { page: 1, filters: parseFilters({ maxPrice: '349999' }) })).total, 0)
    console.log('PASS canonical catalog, price, status and pagination')
    await sql`update ticketing.inventory_pools set capacity = 5 where event_id = ${fixture.event_id}`
    const stock = await catalog.getSalesInventory(salesSessionId)
    const ticketTypeId = stock.ticketTypes.find(t => t.mode === 'GENERAL_ADMISSION')!.id
    const seat = stock.seats[0]!.id
    await queue.prepareSession({ salesSessionId, opensAt: new Date(), closesAt: new Date(Date.now()+600000), admissionRatePerSecond: 50 })
    await Promise.all(users.map(id => queue.join(salesSessionId, id)))
    await queue.openSession(salesSessionId, randomBytes(32))
    assert.equal((await queue.admitNext(salesSessionId, users.length)).length, users.length)
    const claims = await Promise.all(users.map(async id => {
      const status = await queue.getStatus(salesSessionId, id)
      assert(status.admissionToken)
      const token = status.admissionToken
      const input = { token, salesSessionId, userId: id }
      const admission = queue.validateAdmissionToken(input)
      await queue.consumeAdmissionToken(input)
      return { userId: id, salesSessionId, admissionEntryId: admission.entryId, admissionToken: token }
    }))
    console.log('PASS Redis admission', claims.length)
    const results = await Promise.allSettled(claims.map((claim, i) => inventory.createReservation({
      ...claim, items: i < 16 ? [{ kind: 'GENERAL_ADMISSION', ticketTypeId, quantity: 1 }] : [{ kind: 'ASSIGNED_SEAT', eventSeatIds: [seat] }],
    })))
    const successes = results.flatMap((r,i) => {
      if (r.status === 'fulfilled') return [{ ...claims[i]!, ...r.value, index: i }]
      assert.equal((r.reason as Error & {code:string}).code, 'INSUFFICIENT_INVENTORY', String(r.reason))
      return []
    })
    assert.equal(successes.filter(r => r.index < 16).length, 5)
    assert.equal(successes.filter(r => r.index >= 16).length, 1)
    console.log('PASS 16 concurrent GA requests for 5 units and 16 for one seat')
    const first = successes.find(r => r.index < 16)!
    const replay = await inventory.createReservation({ ...claims[first.index]!, items: [{ kind: 'GENERAL_ADMISSION', ticketTypeId, quantity: 1 }] })
    assert.equal(replay.id, first.id)
    const checkout = new CheckoutRepository(sql, cipher)
    const command = { userId: first.userId, reservationId: first.id, idempotencyKey: randomUUID(),
      buyer: { fullName: 'Local test', email: 'buyer@example.invalid', phone: '628000000000' } }
    const order = await checkout.createCheckout(command)
    assert.equal((await checkout.createCheckout(command)).orderId, order.orderId)
    const payments = new PaymentRepository(sql,cipher)
    const notice = { order_id: 'WT-' + order.orderId.replaceAll('-', ''), transaction_id: randomUUID(), transaction_status: 'settlement',
      status_code: '200', gross_amount: String(first.total), merchant_id: 'fixture', signature_key: '0'.repeat(128) }
    await assert.rejects(payments.applyNotification({ ...notice, status_code: '201' }), { code: 'CONFLICT' })
    const applied = await Promise.all([payments.applyNotification(notice), payments.applyNotification(notice)])
    assert.equal(applied.filter(Boolean).length, 1)
    const buyer = new BuyerRepository(sql)
    const tickets = await buyer.listTickets(first.userId)
    assert.equal(tickets.length, 1)
    const ticketId = tickets[0]!.id
    await assert.rejects(buyer.getTicket(ticketId, randomUUID()), { code: 'NOT_FOUND' })
    process.env.TICKET_QR_SIGNING_SECRET = randomBytes(32).toString('hex')
    const qr = issueTicketQrToken(ticketId)
    assert.equal(verifyTicketQrToken(qr.token).ticketId, ticketId)
    await buyer.storeQrToken({ ticketId, userId: first.userId, tokenHash: qr.tokenHash, expiresAt: qr.expiresAt })
    const scan = { ticketId, tokenHash: qr.tokenHash, actorUserId: userId, authorizedTenantId: fixture.tenant_id, gate: 'test' }
    await assert.rejects(buyer.redeemTicket({ ...scan, authorizedTenantId: randomUUID() }), { code: 'CONFLICT' })
    const scans = await Promise.allSettled([buyer.redeemTicket(scan), buyer.redeemTicket(scan)])
    assert.equal(scans.filter(r => r.status === 'fulfilled').length, 1)
    console.log('PASS reservation replay, checkout replay, simulated settlement, ticket ownership, tenant isolation and QR replay')
    await sql`update ticketing.reservations set expires_at = now() - interval '1 second'
      where sales_session_id = ${salesSessionId} and status = 'HELD'`
    const maintenance = new MaintenanceRepository(sql)
    assert.equal(await maintenance.expireReservations(), 5)
    assert.equal(await maintenance.expireReservations(), 0)
    const after = await catalog.getSalesInventory(salesSessionId)
    assert.equal(after.ticketTypes.find(t => t.id === ticketTypeId)?.available, 4)
    assert.equal(after.seats.find(s => s.id === seat)?.available, true)
    const published = await publishedConcerts(sql, { id: fixture.event_id })
    const ga = published.concerts[0]?.ticket_tiers.find(tier => tier.id === ticketTypeId)
    assert.deepEqual([ga?.capacity, ga?.sold, ga?.remaining], [5, 1, 4])
    console.log('PASS expiry returned 4 GA units and one seat exactly once')
    const keys = ['hold', 'stock', 'sequence', 'state', 'expiry', 'tier'].map(part => name + ':' + part)
    try {
      for (const late of [false, true]) {
        const orderId = randomUUID()
        const expiresAtEpochMs = Date.now() + (late ? -60000 : 60000)
        await redis.set(keys[0]!, JSON.stringify({ orderId, quantity: 2, expiresAtEpochMs }))
        const finalize = () => redis.eval(FINALIZE_HOLD_SCRIPT, keys.length, ...keys, userId, 'SUCCESS', orderId)
        assert.deepEqual(await finalize(), late ? [0, 'RELEASED'] : [1, 'SUCCESS'])
        assert.deepEqual(await finalize(), [0, late ? 'RELEASED' : 'COMPLETED'])
        assert.deepEqual(await redis.mget(keys[1]!, keys[5]!), late ? ['2', '2'] : [null, null])
      }
      console.log('PASS Redis Lua settlement before and after expiry, replay and tier stock')
    } finally {
      await redis.del(...keys)
    }
  } finally {
    await sql.end()
    redis.disconnect()
  }
}

async function run() {
  const db = 'wtqa_' + randomBytes(6).toString('hex')
  const compose = fileURLToPath(new URL('../../../infra/compose.yaml', import.meta.url))
  const postgres = (...args: string[]) => execFileSync('docker', [
    'compose', '-f', compose, 'exec', '-T', 'postgres', ...args,
  ], { stdio: 'inherit' })
  postgres('createdb', '-U', 'postgres', '-T', 'war_ticket', db)
  try {
    await verify(db)
  } finally {
    postgres('dropdb', '-U', 'postgres', db)
  }
}

void run().catch((error: unknown) => { console.error(error); process.exitCode = 1 })
