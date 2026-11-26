import { delay, http, HttpResponse } from 'msw'
import { cartItemSchema, quoteInputSchema, walletInputSchema } from '@/contracts'
import { database, save } from '../db/store'
import { fail, parse } from '../db/errors'
import { getCart, setCartItem } from '../db/cart'
import { createQuote, validateCoupon } from '../db/quotes'
import { createOrder } from '../db/orders'
import { updateNft } from '../db/events'
import { sessionFor } from '../db/session'
import { scenarios } from '../scenarios'
import { endpoint } from './http'

export const commerceHandlers = [
  http.get('/api/cart', endpoint(getCart)),
  http.post(
    '/api/cart/items',
    endpoint(
      async (request) =>
        setCartItem(getCart(request), parse(cartItemSchema, await request.json()), true),
      201,
    ),
  ),
  http.patch(
    '/api/cart/items/:nftId/:editionId',
    endpoint(async (request, params) => {
      const cart = getCart(request)
      if (
        !cart.items.some(
          (item) => item.nftId === params.nftId && item.editionId === params.editionId,
        )
      )
        fail(404, 'NOT_FOUND', 'Item não encontrado no carrinho.')
      const body = (await request.json()) as Record<string, unknown>
      return setCartItem(
        cart,
        parse(cartItemSchema, { ...body, nftId: params.nftId, editionId: params.editionId }),
      )
    }),
  ),
  http.delete(
    '/api/cart/items/:nftId/:editionId',
    endpoint((request, params) => {
      const cart = getCart(request)
      cart.items = cart.items.filter(
        (item) => !(item.nftId === params.nftId && item.editionId === params.editionId),
      )
      cart.version++
      save()
      return cart
    }),
  ),
  http.put(
    '/api/cart/coupon',
    endpoint(async (request) => {
      const cart = getCart(request)
      const body = parse(quoteInputSchema, await request.json())
      const code = body.coupon?.trim().toUpperCase() || null
      validateCoupon(code)
      cart.coupon = code
      cart.version++
      save()
      return cart
    }),
  ),
  http.delete(
    '/api/cart/coupon',
    endpoint((request) => {
      const cart = getCart(request)
      cart.coupon = null
      cart.version++
      save()
      return cart
    }),
  ),
  http.post(
    '/api/quotes',
    endpoint(async (request) => {
      const body = parse(quoteInputSchema, await request.json())
      const cart = getCart(request)
      const quote = createQuote(
        cart,
        body.coupon === undefined ? cart.coupon : body.coupon,
        body.acceptChanges,
      )
      const scenario = scenarios.get()
      if (
        cart.items.length &&
        ['price-change-during-checkout', 'sold-out-during-checkout'].includes(scenario) &&
        scenarios.once(`checkout:${cart.id}`)
      ) {
        const nftId = cart.items[0].nftId
        scenarios.schedule(
          () =>
            updateNft({
              type: 'nft.updated',
              resource: { type: 'nft', id: nftId },
              payload:
                scenario === 'sold-out-during-checkout' ? { available: 0 } : { priceEth: '9.99' },
            }),
          800,
        )
      }
      return quote
    }),
  ),
  http.post(
    '/api/orders',
    endpoint(async (request) => {
      const session = sessionFor(request)!
      const { order, created } = createOrder(
        session.user.id,
        request.headers.get('Idempotency-Key'),
        await request.json(),
      )
      if (created && scenarios.get() === 'order-timeout') await delay(12_000)
      return HttpResponse.json(order, { status: created ? 201 : 200 })
    }),
  ),
  http.get(
    '/api/orders',
    endpoint((request) => {
      const id = sessionFor(request)!.user.id
      return database().orders.filter((order) => order.userId === id)
    }),
  ),
  http.get(
    '/api/orders/:orderId',
    endpoint((request, params) => {
      const userId = sessionFor(request)!.user.id
      const order = database().orders.find((value) => value.id === params.orderId)
      if (!order) fail(404, 'NOT_FOUND', 'Pedido não encontrado.')
      if (order.userId !== userId) fail(403, 'FORBIDDEN', 'Você não tem acesso a este pedido.')
      return order
    }),
  ),
  http.get(
    '/api/wallets',
    endpoint((request) => {
      const userId = sessionFor(request)!.user.id
      return database().wallets.filter((wallet) => wallet.userId === userId)
    }),
  ),
  http.post(
    '/api/wallets',
    endpoint(async (request) => {
      const userId = sessionFor(request)!.user.id
      const body = parse(walletInputSchema, await request.json())
      if (
        database().wallets.some((wallet) => wallet.userId === userId && wallet.kind === body.kind)
      )
        fail(409, 'CONFLICT', 'Já existe uma carteira nesta posição.')
      const wallet = { ...body, id: crypto.randomUUID(), userId, version: 1 }
      database().wallets.push(wallet)
      save()
      return wallet
    }, 201),
  ),
  http.patch(
    '/api/wallets/:walletId',
    endpoint(async (request, params) => {
      const userId = sessionFor(request)!.user.id
      const wallet = database().wallets.find(
        (value) => value.id === params.walletId && value.userId === userId,
      )
      if (!wallet) fail(404, 'NOT_FOUND', 'Carteira não encontrada.')
      const body = parse(walletInputSchema, await request.json())
      if (
        database().wallets.some(
          (value) => value.userId === userId && value.id !== wallet.id && value.kind === body.kind,
        )
      )
        fail(409, 'CONFLICT', 'Já existe uma carteira nesta posição.')
      Object.assign(wallet, body, { version: wallet.version + 1 })
      save()
      return wallet
    }),
  ),
]
