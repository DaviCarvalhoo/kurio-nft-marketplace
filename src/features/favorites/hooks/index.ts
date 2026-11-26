import { useMutation, useQuery } from '@tanstack/react-query'
import { favoritesSchema, type Favorites } from '@/contracts'
import { http } from '@/lib/http'
import { keys } from '@/lib/query-keys'
import { queryClient } from '@/lib/query-client'
import { useSession } from '@/features/auth/hooks'

export function useFavorites() {
  const { data: session } = useSession()
  const userId = session?.user.id ?? ''
  const queryKey = keys.favorites(userId)
  const query = useQuery({
    queryKey,
    enabled: Boolean(userId),
    queryFn: async ({ signal }) =>
      favoritesSchema.parse((await http.get('/favorites', { signal })).data),
  })
  const mutation = useMutation({
    mutationFn: async ({ nftId, active }: { nftId: string; active: boolean }) =>
      favoritesSchema.parse(
        (
          await http.request({
            method: active ? 'PUT' : 'DELETE',
            url: `/favorites/${encodeURIComponent(nftId)}`,
          })
        ).data,
      ),
    onMutate: async ({ nftId, active }) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<Favorites>(queryKey) ?? { userId, nftIds: [] }
      if (localStorage.getItem('kurio.token') !== session?.token) return { previous }
      queryClient.setQueryData<Favorites>(queryKey, {
        userId,
        nftIds: active
          ? [...new Set([...(previous?.nftIds ?? []), nftId])]
          : (previous?.nftIds ?? []).filter((id) => id !== nftId),
      })
      return { previous }
    },
    onError: (_, __, context) => {
      if (context?.previous && localStorage.getItem('kurio.token') === session?.token)
        queryClient.setQueryData(queryKey, context.previous)
    },
    onSuccess: (data) => {
      if (localStorage.getItem('kurio.token') === session?.token)
        queryClient.setQueryData(queryKey, data)
    },
    onSettled: () => {
      if (localStorage.getItem('kurio.token') === session?.token)
        void queryClient.invalidateQueries({ queryKey })
    },
  })
  return { ...query, toggle: mutation }
}
