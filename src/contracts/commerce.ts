import { z } from 'zod'
import { ethSchema, networkSchema } from './common'

export const cartItemSchema = z.object({
  nftId: z.string(),
  editionId: z.string(),
  quantity: z.number().int().min(1).max(100),
  observedVersion: z.number().int().optional(),
})
export const cartSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  guestCartId: z.string().nullable(),
  items: z.array(cartItemSchema),
  coupon: z.string().nullable(),
  version: z.number().int(),
})
export const quoteItemSchema = cartItemSchema.extend({
  name: z.string(),
  image: z.string(),
  editionLabel: z.string(),
  unitPriceEth: ethSchema,
  totalEth: ethSchema,
  nftVersion: z.number().int(),
})
export const quoteIssueSchema = z.object({
  code: z.enum(['price_changed', 'out_of_stock', 'insufficient_quantity']),
  nftId: z.string(),
  editionId: z.string(),
  message: z.string(),
})
export const quoteSchema = z.object({
  quoteId: z.string(),
  cartId: z.string(),
  cartVersion: z.number().int(),
  items: z.array(quoteItemSchema),
  subtotal: ethSchema,
  discount: ethSchema,
  networkFee: ethSchema,
  total: ethSchema,
  coupon: z.string().nullable(),
  issues: z.array(quoteIssueSchema),
  expiresAt: z.iso.datetime(),
  nftVersions: z.record(z.string(), z.number()),
})
export const quoteInputSchema = z.object({
  coupon: z.string().max(40).nullable().optional(),
  acceptChanges: z.boolean().optional(),
})
export const walletInputSchema = z
  .object({
    kind: z.enum(['primary', 'secondary']),
    label: z.string().trim().min(2).max(60),
    address: z.string().min(20).max(100),
    network: networkSchema,
  })
  .superRefine((wallet, ctx) => {
    const valid =
      wallet.network === 'Solana'
        ? /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet.address)
        : /^0x[a-fA-F0-9]{40}$/.test(wallet.address)
    if (!valid)
      ctx.addIssue({
        code: 'custom',
        path: ['address'],
        message: 'Endereço inválido para esta rede',
      })
  })
export const walletSchema = z.object({
  id: z.string(),
  userId: z.string(),
  kind: z.enum(['primary', 'secondary']),
  label: z.string(),
  address: z.string(),
  network: networkSchema,
  version: z.number().int(),
})
export const createOrderSchema = z.object({
  quoteId: z.string(),
  walletId: z.string(),
  network: networkSchema,
  collector: z.object({ name: z.string().trim().min(2), email: z.email() }).optional(),
})
export const orderStatusSchema = z.enum(['pending', 'confirmed', 'declined'])
export const orderSchema = z.object({
  id: z.string(),
  userId: z.string(),
  idempotencyKey: z.string(),
  status: orderStatusSchema,
  snapshot: quoteSchema,
  wallet: walletSchema,
  network: networkSchema,
  collector: z.object({ name: z.string(), email: z.email() }),
  txHash: z.string().nullable(),
  explorerUrl: z.string().nullable(),
  version: z.number().int(),
  createdAt: z.iso.datetime(),
  resolvesAt: z.iso.datetime(),
  outcome: z.enum(['confirmed', 'declined']),
})
export type CartItem = z.infer<typeof cartItemSchema>
export type Cart = z.infer<typeof cartSchema>
export type Quote = z.infer<typeof quoteSchema>
export type Wallet = z.infer<typeof walletSchema>
export type WalletInput = z.infer<typeof walletInputSchema>
export type Order = z.infer<typeof orderSchema>
export type CreateOrderInput = z.infer<typeof createOrderSchema>
