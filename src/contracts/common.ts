import { z } from 'zod'

export const ethSchema = z.string().regex(/^(0|[1-9]\d*)(\.\d{1,18})?$/, 'Valor ETH inválido')
export const networkSchema = z.enum(['Ethereum', 'Polygon', 'Solana'])
export const errorCodeSchema = z.enum([
  'VALIDATION',
  'UNAUTHENTICATED',
  'SESSION_EXPIRED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'OUT_OF_STOCK',
  'PRICE_CHANGED',
  'COUPON_INVALID',
  'COUPON_EXPIRED',
  'IDEMPOTENCY_CONFLICT',
  'TRANSIENT',
])
export const apiErrorSchema = z.object({
  code: errorCodeSchema,
  message: z.string(),
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
})
export type ApiError = z.infer<typeof apiErrorSchema>
export type Network = z.infer<typeof networkSchema>
export const idSchema = z.string().min(1).max(120)
