import { createOrderSchema, type MockEventInput, type Order, type RealtimeEvent } from '@/contracts'
import { database, save } from './store'
import { fail, parse } from './errors'
import { available } from './cart'
import { validateCoupon } from './quotes'
import { nftEvent, publishEvent, replayEvent } from './events'
import { scenarios } from '../scenarios'

const timers = new Map<string, ReturnType<typeof setTimeout>>()
let orderDelay = 1800
export function setOrderDelay(delay: number) {
  orderDelay = Math.max(0, Math.min(3_600_000, delay))
}
export function clearOrderTimers() {
  timers.forEach(clearTimeout)
  timers.clear()
}
export function advanceOrder(
  id: string,
  status: 'confirmed' | 'declined',
  envelope?: { eventId?: string; version?: number },
) {
  const db = database()
  const order = db.orders.find((item) => item.id === id)
  if (!order) fail(404, 'NOT_FOUND', 'Pedido não encontrado.')
  if (order.status !== 'pending') return order
  clearTimeout(timers.get(id))
  timers.delete(id)
  order.status = status
  order.version = envelope?.version ?? order.version + 1
  order.txHash = status === 'confirmed' ? `simulated-0x${order.id.replaceAll('-', '')}` : null
  order.explorerUrl =
    status === 'confirmed' ? `https://example.com/kurio/simulated/tx/${order.txHash}` : null
  if (status === 'confirmed') {
    const changed = new Set<string>()
    for (const item of order.snapshot.items) {
      const nft = db.nfts.find((value) => value.id === item.nftId)!
      const edition = nft.editions.find((value) => value.id === item.editionId)!
      edition.available = Math.max(0, edition.available - item.quantity)
      changed.add(nft.id)
      const cart = db.carts[order.snapshot.cartId]
      const current = cart?.items.find(
        (value) => value.nftId === item.nftId && value.editionId === item.editionId,
      )
      if (current && cart) {
        current.quantity = Math.max(0, current.quantity - item.quantity)
        cart.items = cart.items.filter((value) => value.quantity > 0)
        cart.version++
        if (!cart.items.length) cart.coupon = null
      }
    }
    for (const id of changed) {
      const nft = db.nfts.find((value) => value.id === id)!
      nft.version++
      publishEvent(nftEvent(nft))
    }
  }
  save()
  const event: RealtimeEvent = {
    type: 'order.updated',
    eventId: envelope?.eventId ?? crypto.randomUUID(),
    resource: { type: 'order', id },
    version: order.version,
    userId: order.userId,
    payload: structuredClone(order),
    occurredAt: new Date().toISOString(),
  }
  publishEvent(event)
  return order
}
export function emitOrder(input: MockEventInput) {
  if (replayEvent(input.eventId)) return
  const order = database().orders.find((value) => value.id === input.resource.id)
  if (!order) fail(404, 'NOT_FOUND', 'Pedido não encontrado.')
  const status = input.payload.status
  if (status !== 'pending' && status !== 'confirmed' && status !== 'declined')
    fail(422, 'VALIDATION', 'Status do pedido inválido.')
  const version = input.version ?? order.version + 1
  if (order.status === 'pending' && status !== 'pending' && version > order.version) {
    advanceOrder(order.id, status, { eventId: input.eventId, version })
    return
  }
  // Replayed/old packets exercise the actual socket client without regressing REST or terminals.
  publishEvent({
    type: 'order.updated',
    eventId: input.eventId ?? crypto.randomUUID(),
    resource: { type: 'order', id: order.id },
    version,
    userId: order.userId,
    occurredAt: new Date().toISOString(),
    payload: { ...structuredClone(order), status, version },
  })
}
export function scheduleOrder(order: Order) {
  if (order.status !== 'pending' || timers.has(order.id)) return
  const remaining = Math.max(0, Date.parse(order.resolvesAt) - Date.now())
  timers.set(
    order.id,
    setTimeout(() => advanceOrder(order.id, order.outcome), remaining),
  )
}
export function resumeOrders() {
  database().orders.forEach(scheduleOrder)
}
export function createOrder(userId: string, key: string | null, input: unknown) {
  if (!key || key.length > 160) fail(422, 'VALIDATION', 'Informe uma chave de idempotência válida.')
  const body = parse(createOrderSchema, input)
  const fingerprint = JSON.stringify(body)
  const db = database()
  const attemptKey = `${userId}:${key}`
  const attempt = db.attempts[attemptKey]
  if (attempt) {
    if (attempt.fingerprint !== fingerprint)
      fail(409, 'IDEMPOTENCY_CONFLICT', 'Esta tentativa já foi usada com outros dados.')
    return { order: db.orders.find((order) => order.id === attempt.orderId)!, created: false }
  }
  const stored = db.quotes[body.quoteId]
  if (!stored) fail(404, 'NOT_FOUND', 'Cotação não encontrada. Atualize os valores.')
  if (stored.userId !== userId) fail(403, 'FORBIDDEN', 'Esta cotação pertence a outra sessão.')
  const quote = stored.quote
  const cart = db.carts[quote.cartId]
  if (!cart || !quote.items.length) fail(422, 'VALIDATION', 'Adicione um NFT antes de comprar.')
  if (
    Date.parse(quote.expiresAt) <= Date.now() ||
    cart.version !== quote.cartVersion ||
    quote.coupon !== cart.coupon
  )
    fail(409, 'PRICE_CHANGED', 'A cotação mudou ou expirou. Revise uma nova cotação.')
  validateCoupon(quote.coupon)
  for (const item of quote.items) {
    const { nft, edition, remaining } = available(item.nftId, item.editionId)
    if (remaining < item.quantity)
      fail(409, 'OUT_OF_STOCK', 'A disponibilidade mudou. Revise o carrinho.')
    if (nft.version !== quote.nftVersions[nft.id] || edition.priceEth !== item.unitPriceEth)
      fail(409, 'PRICE_CHANGED', 'Os valores mudaram. Atualize e revise a cotação.')
  }
  if (quote.issues.length)
    fail(409, 'PRICE_CHANGED', 'Revise as alterações do carrinho antes de comprar.')
  const wallet = db.wallets.find((value) => value.id === body.walletId && value.userId === userId)
  if (!wallet) fail(404, 'NOT_FOUND', 'Carteira não encontrada.')
  if (wallet.network !== body.network)
    fail(422, 'VALIDATION', 'A carteira selecionada não pertence a esta rede.', {
      network: ['Selecione a rede da carteira.'],
    })
  const user = db.users.find((value) => value.profile.id === userId)!.profile
  const order: Order = {
    id: crypto.randomUUID(),
    userId,
    idempotencyKey: key,
    status: 'pending',
    snapshot: structuredClone(quote),
    wallet: structuredClone(wallet),
    network: body.network,
    collector: body.collector ?? { name: user.name, email: user.email },
    txHash: null,
    explorerUrl: null,
    version: 1,
    createdAt: new Date().toISOString(),
    resolvesAt: new Date(Date.now() + orderDelay).toISOString(),
    outcome: scenarios.get() === 'payment-declined' ? 'declined' : 'confirmed',
  }
  db.orders.push(order)
  db.attempts[attemptKey] = { fingerprint, orderId: order.id }
  save()
  scheduleOrder(order)
  return { order, created: true }
}
