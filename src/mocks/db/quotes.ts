import Big from 'big.js'
import type { Cart, Quote } from '@/contracts'
import { database, save } from './store'
import { available } from './cart'
import { fail } from './errors'
import { scenarios } from '../scenarios'

export function validateCoupon(code: string | null) {
  if (!code) return
  if (code === 'VELHO' || scenarios.get() === 'coupon-expired')
    fail(422, 'COUPON_EXPIRED', 'Este cupom expirou.')
  if (!['KURIO10', 'FRETE0', 'GAS0'].includes(code))
    fail(422, 'COUPON_INVALID', 'Cupom inválido. Confira o código.')
}
export function createQuote(
  cart: Cart,
  coupon: string | null = cart.coupon,
  acceptChanges = false,
): Quote {
  coupon = coupon?.trim().toUpperCase() || null
  validateCoupon(coupon)
  const issues: Quote['issues'] = []
  const items = cart.items.map((item) => {
    const { nft, edition, remaining } = available(item.nftId, item.editionId)
    if (!remaining)
      issues.push({
        code: 'out_of_stock',
        nftId: nft.id,
        editionId: edition.id,
        message: `${nft.name}: edição esgotada.`,
      })
    else if (item.quantity > Math.min(remaining, edition.maxPerOrder))
      issues.push({
        code: 'insufficient_quantity',
        nftId: nft.id,
        editionId: edition.id,
        message: `${nft.name}: quantidade disponível insuficiente.`,
      })
    if (item.observedVersion !== undefined && item.observedVersion < nft.version && !acceptChanges)
      issues.push({
        code: 'price_changed',
        nftId: nft.id,
        editionId: edition.id,
        message: `${nft.name}: preço ou disponibilidade mudou. Revise os valores.`,
      })
    if (acceptChanges) item.observedVersion = nft.version
    return {
      ...item,
      name: nft.name,
      image: nft.images[0].src,
      editionLabel: edition.label,
      unitPriceEth: edition.priceEth,
      totalEth: new Big(edition.priceEth).times(item.quantity).toFixed(),
      nftVersion: nft.version,
    }
  })
  if (acceptChanges) {
    cart.version++
    save()
  }
  const subtotal = items.reduce((sum, item) => sum.plus(item.totalEth), new Big(0))
  const discount =
    coupon === 'KURIO10' ? subtotal.times('0.1').round(18, Big.roundDown) : new Big(0)
  const networkFee =
    !items.length || coupon === 'GAS0' || coupon === 'FRETE0' ? new Big(0) : new Big('0.003')
  const quote: Quote = {
    quoteId: crypto.randomUUID(),
    cartId: cart.id,
    cartVersion: cart.version,
    items,
    subtotal: subtotal.toFixed(),
    discount: discount.toFixed(),
    networkFee: networkFee.toFixed(),
    total: subtotal.minus(discount).plus(networkFee).toFixed(),
    coupon,
    issues,
    expiresAt: new Date(Date.now() + 120_000).toISOString(),
    nftVersions: Object.fromEntries(items.map((item) => [item.nftId, item.nftVersion])),
  }
  database().quotes[quote.quoteId] = { userId: cart.userId, quote }
  save()
  return quote
}
