import type { Cart, CartItem } from '@/contracts'
import { database, save } from './store'
import { fail } from './errors'
import { sessionFor } from './session'

export function getCart(request: Request): Cart {
  const user = sessionFor(request, false)?.user
  const guestCartId = request.headers.get('X-Guest-Cart-Id')
  if (!user && !guestCartId) fail(422, 'VALIDATION', 'Identificação do carrinho ausente.')
  const key = user ? `user:${user.id}` : `guest:${guestCartId}`
  if (!database().carts[key]) {
    database().carts[key] = {
      id: key,
      userId: user?.id ?? null,
      guestCartId: user ? null : guestCartId,
      items: [],
      coupon: null,
      version: 1,
    }
    save()
  }
  return database().carts[key]
}
export function available(nftId: string, editionId: string) {
  const nft = database().nfts.find((item) => item.id === nftId)
  const edition = nft?.editions.find((item) => item.id === editionId)
  if (!nft || !edition) fail(404, 'NOT_FOUND', 'NFT ou edição não encontrado.')
  const reserved = database()
    .orders.filter((order) => order.status === 'pending')
    .flatMap((order) => order.snapshot.items)
    .filter((item) => item.nftId === nftId && item.editionId === editionId)
    .reduce((sum, item) => sum + item.quantity, 0)
  return { nft, edition, remaining: Math.max(0, edition.available - reserved) }
}
export function setCartItem(cart: Cart, input: CartItem, add = false) {
  const { nft, edition, remaining } = available(input.nftId, input.editionId)
  const existing = cart.items.find(
    (item) => item.nftId === input.nftId && item.editionId === input.editionId,
  )
  const quantity = input.quantity + (add ? (existing?.quantity ?? 0) : 0)
  if (!remaining) fail(409, 'OUT_OF_STOCK', 'Esta edição está esgotada.')
  if (quantity > Math.min(remaining, edition.maxPerOrder))
    fail(
      409,
      'CONFLICT',
      `O limite disponível é ${Math.min(remaining, edition.maxPerOrder)} por pedido.`,
    )
  if (existing) {
    existing.quantity = quantity
    existing.observedVersion = nft.version
  } else cart.items.push({ ...input, quantity, observedVersion: nft.version })
  cart.version++
  save()
  return cart
}
export function mergeGuestCart(userId: string, guestCartId?: string) {
  if (!guestCartId) return
  const source = database().carts[`guest:${guestCartId}`]
  if (!source) return
  const key = `user:${userId}`
  const target = database().carts[key] ?? {
    id: key,
    userId,
    guestCartId: null,
    items: [],
    coupon: null,
    version: 1,
  }
  for (const item of source.items) {
    const { nft, edition, remaining } = available(item.nftId, item.editionId)
    const existing = target.items.find(
      (value) => value.nftId === item.nftId && value.editionId === item.editionId,
    )
    const quantity = Math.min(
      remaining,
      edition.maxPerOrder,
      item.quantity + (existing?.quantity ?? 0),
    )
    if (quantity > 0) {
      if (existing) existing.quantity = quantity
      else target.items.push({ ...item, quantity, observedVersion: nft.version })
    }
  }
  target.coupon ??= source.coupon
  target.version++
  database().carts[key] = target
  delete database().carts[`guest:${guestCartId}`]
  save()
}
