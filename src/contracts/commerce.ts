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
    address: z.string().min(3).max(100),
    network: networkSchema,
    displayName: z.string().max(100).optional(),
    profileName: z.string().max(100).optional(),
    secondaryAddress: z.string().max(100).optional(),
    provider: z.enum(['MetaMask', 'Coinbase Wallet', 'WalletConnect']).optional(),
    referral: z.string().max(100).optional(),
    email: z.union([z.email(), z.literal('')]).optional(),
    ens: z.string().max(100).optional(),
  })
  .superRefine((wallet, ctx) => {
    const valid =
      wallet.network === 'Solana'
        ? /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet.address)
        : /^0x[a-fA-F0-9]{40}$/.test(wallet.address) ||
          /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.eth$/i.test(wallet.address)
    if (!valid)
      ctx.addIssue({
        code: 'custom',
        path: ['address'],
        message: 'Endereço inválido para esta rede',
      })
    if (
      wallet.secondaryAddress &&
      !/^0x[a-fA-F0-9]{40}$/.test(wallet.secondaryAddress) &&
      !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.eth$/i.test(wallet.secondaryAddress)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['secondaryAddress'],
        message: 'Informe um endereço 0x válido ou um nome .eth.',
      })
    if (wallet.ens && !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.eth$/i.test(wallet.ens))
      ctx.addIssue({
        code: 'custom',
        path: ['ens'],
        message: 'Use letras, números ou hífen no nome ENS.',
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
  displayName: z.string().optional(),
  profileName: z.string().optional(),
  secondaryAddress: z.string().optional(),
  provider: z.enum(['MetaMask', 'Coinbase Wallet', 'WalletConnect']).optional(),
  referral: z.string().optional(),
  email: z.string().optional(),
  ens: z.string().optional(),
})
export const createOrderSchema = z.object({
  quoteId: z.string(),
  walletId: z.string(),
  network: networkSchema,
  collector: z
    .object({
      name: z.string().trim().min(2),
      email: z.email(),
      username: z.string().optional(),
      profileName: z.string().optional(),
      referral: z.string().optional(),
      ens: z.string().optional(),
      note: z.string().max(500).optional(),
    })
    .optional(),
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
  collector: z.object({
    name: z.string(),
    email: z.email(),
    username: z.string().optional(),
    profileName: z.string().optional(),
    referral: z.string().optional(),
    ens: z.string().optional(),
    note: z.string().optional(),
  }),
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
