import { expect, it, vi } from 'vitest'
import { runWorker } from './run-worker'

it('drains work before closing connections on shutdown', async () => {
  const controller = new AbortController()
  const events: string[] = []
  const tick = async () => {
    controller.abort()
    await Promise.resolve()
    events.push('committed')
  }
  await runWorker(controller.signal, 60000, tick, () => {
    events.push('closed')
    return Promise.resolve()
  })
  expect(events).toEqual(['committed', 'closed'])
})

it('interrupts idle sleep and never starts a second tick', async () => {
  const controller = new AbortController()
  const tick = vi.fn(async () => {})
  const close = vi.fn(async () => {})
  const running = runWorker(controller.signal, 60000, tick, close)
  await Promise.resolve()
  controller.abort()
  await running
  expect(tick).toHaveBeenCalledOnce()
  expect(close).toHaveBeenCalledOnce()
})

it('still closes connections on an unexpected failure', async () => {
  const close = vi.fn(async () => {})
  const tick = () => Promise.reject(new Error('failed'))
  await expect(runWorker(new AbortController().signal, 1, tick, close)).rejects.toThrow('failed')
  expect(close).toHaveBeenCalledOnce()
})
