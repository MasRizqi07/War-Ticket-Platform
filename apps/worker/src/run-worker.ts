import { setTimeout as delay } from 'node:timers/promises'

export async function runWorker(
  signal: AbortSignal,
  intervalMs: number,
  tick: () => Promise<void>,
  close: () => Promise<void>,
): Promise<void> {
  try {
    while (!signal.aborted) {
      await tick()
      if (signal.aborted) break
      try {
        await delay(intervalMs, undefined, { signal })
      } catch (error) {
        if (!signal.aborted) throw error
      }
    }
  } finally {
    await close()
  }
}
