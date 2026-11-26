import { nftSchema, type MockEventInput, type Nft, type RealtimeEvent } from '@/contracts'
import { broadcast, database, save } from './store'
import { fail } from './errors'

const history = new Map<string, RealtimeEvent>()
export function clearEventHistory() {
  history.clear()
}
export function replayEvent(eventId?: string) {
  const event = eventId ? history.get(eventId) : undefined
  if (event) broadcast(event)
  return event
}
export function publishEvent(event: RealtimeEvent) {
  history.set(event.eventId, structuredClone(event))
  if (history.size > 2000) history.delete(history.keys().next().value!)
  broadcast(event)
}

export function nftEvent(nft: Nft, eventId: string = crypto.randomUUID()): RealtimeEvent {
  return {
    type: 'nft.updated',
    eventId,
    resource: { type: 'nft', id: nft.id },
    version: nft.version,
    payload: structuredClone(nft),
    occurredAt: new Date().toISOString(),
  }
}
export function updateNft(input: MockEventInput) {
  const replay = replayEvent(input.eventId)
  if (replay) return replay
  const nft = database().nfts.find((item) => item.id === input.resource.id)
  if (!nft) fail(404, 'NOT_FOUND', 'NFT não encontrado.')
  const version = input.version ?? nft.version + 1
  const patch = input.payload
  const next = nftSchema.parse({
    ...nft,
    ...patch,
    id: nft.id,
    version,
    editions: Array.isArray(patch.editions)
      ? patch.editions
      : nft.editions.map((edition, index) =>
          index === 0
            ? {
                ...edition,
                ...(typeof patch.priceEth === 'string' ? { priceEth: patch.priceEth } : {}),
                ...(typeof patch.available === 'number' ? { available: patch.available } : {}),
              }
            : edition,
        ),
  })
  // Older events may be transmitted to test deduplication, but never regress REST state.
  if (version > nft.version) {
    Object.assign(nft, next)
    save()
  }
  const event = nftEvent(next, input.eventId)
  publishEvent(event)
  return event
}
