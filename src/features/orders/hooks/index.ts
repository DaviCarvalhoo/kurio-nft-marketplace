import { useMutation, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { useEffect } from 'react'
import { apiErrorSchema, orderSchema, type CreateOrderInput } from '@/contracts'
import { http } from '@/lib/http'
import { keys } from '@/lib/query-keys'
import { useSession } from '@/features/auth/hooks'
import { attemptStorageKey, clearSettledAttempt, readAttempt } from '@/lib/order-attempt'
import { queryClient } from '@/lib/query-client'

export function useCreateOrder() {
  const { data: session } = useSession()
  const userId = session?.user.id ?? ''
  return useMutation({
    mutationFn: async (input: CreateOrderInput) => {
      const storageKey = attemptStorageKey(userId)
      let attempt = readAttempt(userId)
      attempt ??= { key: crypto.randomUUID(), body: input }
      sessionStorage.setItem(storageKey, JSON.stringify(attempt))
      try {
        const order = orderSchema.parse(
          (
            await http.post('/orders', attempt.body, {
              headers: { 'Idempotency-Key': attempt.key },
            })
          ).data,
        )
        clearSettledAttempt(order)
        return order
      } catch (error) {
        // A network/timeout failure is ambiguous: preserve exact key AND body for recovery.
        const detail = axios.isAxiosError(error)
          ? apiErrorSchema.safeParse(error.response?.data)
          : null
        if (
          detail?.success &&
          [
            'VALIDATION',
            'PRICE_CHANGED',
            'OUT_OF_STOCK',
            'COUPON_INVALID',
            'COUPON_EXPIRED',
            'NOT_FOUND',
          ].includes(detail.data.code)
        ) {
          sessionStorage.removeItem(storageKey)
          await queryClient.invalidateQueries({
            predicate: ({ queryKey }) =>
              queryKey[1] === userId && ['cart', 'quote'].includes(String(queryKey[2])),
          })
        }
        throw error
      }
    },
  })
}
export function useOrder(id: string) {
  const { data: session } = useSession()
  const userId = session?.user.id ?? ''
  const query = useQuery({
    queryKey: keys.order(userId, id),
    enabled: Boolean(userId),
    queryFn: async ({ signal }) => {
      const order = orderSchema.parse(
        (await http.get(`/orders/${encodeURIComponent(id)}`, { signal })).data,
      )
      return order
    },
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 2000 : false),
  })
  useEffect(() => {
    if (query.data) clearSettledAttempt(query.data)
  }, [query.data])
  return query
}
