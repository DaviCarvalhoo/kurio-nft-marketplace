import { io, type Socket } from 'socket.io-client'
import { realtimeEventSchema, type Cart, type Nft, type Quote } from '@/contracts'
import { queryClient } from '../query-client'
import { keys } from '../query-keys'
import { guestCartId } from '../http'
import { eth } from '../money'

let socket: Socket | undefined
let identity: string | null = null
let generation = 0
let tokenInUse: string | null = null
const seen = new Set<string>()
const versions = new Map<string, number>()
export function disconnectRealtime() {
  generation++
  socket?.removeAllListeners()
  socket?.disconnect()
  socket = undefined
  identity = null
  tokenInUse = null
  seen.clear()
  versions.clear()
  if (window.__kurioRealtime) window.__kurioRealtime.connected = false
}
export function connectRealtime(userId: string | null, token: string | null) {
  if (socket && identity === userId && tokenInUse === token) return
  disconnectRealtime()
  identity = userId
  tokenInUse = token
  const currentGeneration = generation
  socket = io(import.meta.env.VITE_SOCKET_URL || location.origin, {
    transports: ['websocket'],
    auth: { token },
    query: token ? { token } : {},
    autoConnect: false,
  })
  const current = socket
  window.__kurioRealtime = {
    connected: false,
    disconnect: () => current.disconnect(),
    reconnect: () => current.connect(),
  }
  current.on('connect', () => {
    if (currentGeneration !== generation) return
    window.__kurioRealtime!.connected = true
    void queryClient.invalidateQueries({ refetchType: 'active' })
  })
  current.on('disconnect', () => {
    if (currentGeneration === generation && window.__kurioRealtime)
      window.__kurioRealtime.connected = false
  })
  const handle = (raw: unknown) => {
    if (currentGeneration !== generation) return
    const parsed = realtimeEventSchema.safeParse(raw)
    if (!parsed.success) return
    const event = parsed.data
    if (event.type === 'order.updated' && event.userId !== identity) return
    const key = `${event.resource.type}:${event.resource.id}`
    const cached = queryClient.getQueryData<{ version: number }>(
      event.type === 'nft.updated'
        ? keys.nft(event.resource.id)
        : keys.order(identity ?? '', event.resource.id),
    )
    if (
      seen.has(event.eventId) ||
      event.version <= Math.max(versions.get(key) ?? 0, cached?.version ?? 0)
    )
      return
    seen.add(event.eventId)
    if (seen.size > 2000) seen.delete(seen.values().next().value!)
    versions.set(key, event.version)
    if (event.type === 'nft.updated') {
      const cartIdentity = identity ?? `guest:${guestCartId()}`
      const cartKey = keys.cart(cartIdentity)
      const cart = queryClient.getQueryData<Cart>(cartKey)
      const previous = queryClient.getQueryData<Nft>(keys.nft(event.payload.id))
      const quotes = queryClient.getQueriesData<Quote>({
        queryKey: [cartKey[0], cartIdentity, 'quote', cart?.version ?? 0],
      })
      const affected =
        cart?.items.filter((item) => {
          if (item.nftId !== event.payload.id) return false
          const edition = event.payload.editions.find((value) => value.id === item.editionId)
          const oldEdition = previous?.editions.find((value) => value.id === item.editionId)
          const quoted = quotes
            .flatMap(([, quote]) => quote?.items ?? [])
            .find((value) => value.nftId === item.nftId && value.editionId === item.editionId)
          const oldPrice = oldEdition?.priceEth ?? quoted?.unitPriceEth
          return (
            !edition ||
            (oldPrice !== undefined && eth(oldPrice) !== eth(edition.priceEth)) ||
            (edition.available < item.quantity &&
              (oldEdition === undefined || edition.available < oldEdition.available))
          )
        }) ?? []
      queryClient.setQueriesData<Nft>(
        {
          queryKey: keys.nfts,
          predicate: ({ state }) => (state.data as Nft | undefined)?.id === event.payload.id,
        },
        (previous) => (previous && previous.version >= event.version ? previous : event.payload),
      )
      queryClient.setQueryData(
        keys.nft(event.payload.id),
        (previous: { version: number } | undefined) =>
          previous && previous.version >= event.version ? previous : event.payload,
      )
      void queryClient.invalidateQueries({ queryKey: keys.catalogs })
      void queryClient
        .invalidateQueries({
          predicate: ({ queryKey }) => ['cart', 'quote'].includes(String(queryKey[2])),
        })
        .then(() => {
          if (currentGeneration !== generation) return
          const refreshed = queryClient.getQueryData<Cart>(cartKey)
          // A confirmação consome os itens antes do evento de estoque chegar ao cliente.
          const needsReview = affected.some((item) => {
            const remaining = refreshed?.items.find(
              (value) => value.nftId === item.nftId && value.editionId === item.editionId,
            )
            return remaining && remaining.quantity >= item.quantity
          })
          if (needsReview && queryClient.getQueryState(cartKey)?.status === 'success')
            window.dispatchEvent(
              new CustomEvent('kurio:notice', {
                detail: 'Preço ou disponibilidade atualizado. Revise os valores antes de comprar.',
              }),
            )
        })
    } else if (identity) {
      // Receiving a terminal event is not receipt delivery: a timed-out POST may
      // still need its exact key/body to recover. useOrder clears it on display.
      queryClient.setQueryData(
        keys.order(identity, event.payload.id),
        (previous: { version: number; status: string } | undefined) =>
          previous && (previous.version >= event.version || previous.status !== 'pending')
            ? previous
            : event.payload,
      )
      void queryClient.invalidateQueries({ queryKey: keys.cart(identity) })
      void queryClient.invalidateQueries({ queryKey: keys.orders(identity) })
    }
  }
  current.on('nft.updated', handle)
  current.on('order.updated', handle)
  current.connect()
}
