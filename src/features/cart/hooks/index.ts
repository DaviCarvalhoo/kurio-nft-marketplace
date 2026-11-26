import { useMutation, useQuery } from '@tanstack/react-query'
import { cartSchema, quoteSchema, type CartItem, type Cart, type Quote } from '@/contracts'
import { guestCartId, http } from '@/lib/http'
import { keys } from '@/lib/query-keys'
import { queryClient } from '@/lib/query-client'
import { useSession } from '@/features/auth/hooks'

export function useCartIdentity() {
  const { data: session } = useSession()
  return session?.user.id ?? `guest:${guestCartId()}`
}
export function useCart() {
  const identity = useCartIdentity()
  const session = useSession()
  return useQuery({
    queryKey: keys.cart(identity),
    enabled: !session.isPending,
    queryFn: async ({ signal }) => cartSchema.parse((await http.get('/cart', { signal })).data),
  })
}
export type CartAction =
  | { type: 'add'; item: CartItem }
  | { type: 'update'; item: CartItem }
  | { type: 'remove'; nftId: string; editionId: string }
  | { type: 'coupon'; code: string | null }
export function useCartMutation() {
  const identity = useCartIdentity()
  const { data: session } = useSession()
  const token = session?.token ?? null
  return useMutation({
    mutationFn: async (action: CartAction) => {
      if (action.type === 'add')
        return cartSchema.parse((await http.post('/cart/items', action.item)).data)
      if (action.type === 'update')
        return cartSchema.parse(
          (
            await http.patch(
              `/cart/items/${encodeURIComponent(action.item.nftId)}/${encodeURIComponent(action.item.editionId)}`,
              action.item,
            )
          ).data,
        )
      if (action.type === 'remove')
        return cartSchema.parse(
          (
            await http.delete(
              `/cart/items/${encodeURIComponent(action.nftId)}/${encodeURIComponent(action.editionId)}`,
            )
          ).data,
        )
      return cartSchema.parse(
        (action.code
          ? await http.put('/cart/coupon', { coupon: action.code })
          : await http.delete('/cart/coupon')
        ).data,
      )
    },
    onSuccess: (cart) => {
      if (
        localStorage.getItem('kurio.token') === token &&
        (cart.userId ? cart.userId === identity : identity.startsWith('guest:'))
      ) {
        queryClient.setQueryData(keys.cart(identity), cart)
        void queryClient.invalidateQueries({
          predicate: ({ queryKey }) => queryKey[1] === identity && queryKey[2] === 'quote',
        })
      }
    },
  })
}
export function useQuote(cart?: Cart, acceptChanges = false) {
  const identity = useCartIdentity()
  return useQuery<Quote>({
    queryKey: keys.quote(identity, cart?.version ?? 0, acceptChanges),
    enabled: Boolean(cart),
    staleTime: 15_000,
    refetchInterval: (query) =>
      query.state.data?.items.length
        ? Math.max(1000, Date.parse(query.state.data.expiresAt) - Date.now() - 10_000)
        : false,
    queryFn: async ({ signal }) =>
      quoteSchema.parse((await http.post('/quotes', { acceptChanges }, { signal })).data),
  })
}
export function useAcceptQuote() {
  return useMutation({
    mutationFn: async () => {
      await http.post('/quotes', { acceptChanges: true })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        predicate: ({ queryKey }) => ['cart', 'quote'].includes(String(queryKey[2])),
      })
    },
  })
}
