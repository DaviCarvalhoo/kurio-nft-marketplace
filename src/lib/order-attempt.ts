import type { CreateOrderInput, Order } from '@/contracts'

export interface OrderAttempt {
  key: string
  body: CreateOrderInput
}
export const attemptStorageKey = (userId: string) => `kurio.order-attempt:${userId}`
export function readAttempt(userId: string): OrderAttempt | null {
  try {
    const value = JSON.parse(
      sessionStorage.getItem(attemptStorageKey(userId)) ?? 'null',
    ) as OrderAttempt | null
    return value && typeof value.key === 'string' && value.body ? value : null
  } catch {
    return null
  }
}
export function clearSettledAttempt(order: Order) {
  if (order.status !== 'pending' && readAttempt(order.userId)?.key === order.idempotencyKey)
    sessionStorage.removeItem(attemptStorageKey(order.userId))
}
