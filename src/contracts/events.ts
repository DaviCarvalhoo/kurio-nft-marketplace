import { z } from 'zod'
import { nftSchema } from './nft'
import { orderSchema } from './commerce'

const envelope = z.object({
  eventId: z.string(),
  resource: z.object({ type: z.enum(['nft', 'order']), id: z.string() }),
  version: z.number().int().positive(),
  occurredAt: z.iso.datetime(),
  userId: z.string().optional(),
})
export const realtimeEventSchema = z.discriminatedUnion('type', [
  envelope.extend({
    type: z.literal('nft.updated'),
    resource: z.object({ type: z.literal('nft'), id: z.string() }),
    payload: nftSchema,
  }),
  envelope.extend({
    type: z.literal('order.updated'),
    resource: z.object({ type: z.literal('order'), id: z.string() }),
    payload: orderSchema,
    userId: z.string(),
  }),
])
export type RealtimeEvent = z.infer<typeof realtimeEventSchema>
export type MockEventInput = {
  type: 'nft.updated' | 'order.updated'
  resource: { type: 'nft' | 'order'; id: string }
  eventId?: string
  version?: number
  payload: Record<string, unknown>
}
