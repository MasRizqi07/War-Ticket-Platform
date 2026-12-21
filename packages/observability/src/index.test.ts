import { expect, it, vi } from 'vitest'
import { createLogger, requestId } from './index'

it('redacts nested credentials and handles circular references', () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})
  try {
    const context: Record<string, unknown> = { items: [{ signature_key: 'private', token: 'private' }] }
    context.self = context
    createLogger({ databaseUrl: 'private' }).child({ email: 'private' }).info('ok', context)
    const line = String(log.mock.calls[0]?.[0])
    expect(line).not.toContain('private')
    expect(JSON.parse(line)).toMatchObject({ message: 'ok', databaseUrl: '[redacted]', self: '[circular]' })
  } finally {
    log.mockRestore()
  }
})

it('keeps valid correlation IDs and replaces malformed values', () => {
  expect(requestId('test-1234')).toBe('test-1234')
  expect(requestId('a\nb')).toMatch(/^[a-f0-9-]{36}$/)
})
