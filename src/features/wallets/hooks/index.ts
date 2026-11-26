import { useMutation, useQuery } from '@tanstack/react-query'
import { walletSchema, type WalletInput } from '@/contracts'
import { http } from '@/lib/http'
import { queryClient } from '@/lib/query-client'
import { keys } from '@/lib/query-keys'
import { useSession } from '@/features/auth/hooks'

export function useWallets() {
  const { data: session } = useSession()
  const id = session?.user.id ?? ''
  return useQuery({
    queryKey: keys.wallets(id),
    enabled: Boolean(id),
    queryFn: async ({ signal }) =>
      walletSchema.array().parse((await http.get('/wallets', { signal })).data),
  })
}
export function useSaveWallet() {
  const { data: session } = useSession()
  return useMutation({
    mutationFn: async ({ id, ...input }: WalletInput & { id?: string }) =>
      walletSchema.parse(
        (id
          ? await http.patch(`/wallets/${encodeURIComponent(id)}`, input)
          : await http.post('/wallets', input)
        ).data,
      ),
    onSuccess: () => {
      if (localStorage.getItem('kurio.token') === session?.token)
        void queryClient.invalidateQueries({ queryKey: keys.wallets(session?.user.id ?? '') })
    },
  })
}
