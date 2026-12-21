import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import { createReservationRequestSchema } from './index'

it.each([[3, true], [4, false]] as const)('checks %i general admission tickets and one seat', (quantity, valid) => {
  const result = createReservationRequestSchema.safeParse({
    salesSessionId: randomUUID(), admissionToken: randomUUID(),
    items: [
      { kind: 'GENERAL_ADMISSION', ticketTypeId: randomUUID(), quantity },
      { kind: 'ASSIGNED_SEAT', eventSeatIds: [randomUUID()] },
    ],
  })
  expect(result.success).toBe(valid)
})
