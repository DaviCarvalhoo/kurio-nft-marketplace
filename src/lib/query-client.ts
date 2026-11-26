import { QueryClient } from '@tanstack/react-query'
import axios from 'axios'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 300_000,
      refetchOnWindowFocus: true,
      retry: (count, error) =>
        count < 1 &&
        (!axios.isAxiosError(error) || !error.response || error.response.status >= 500),
    },
    mutations: { retry: false },
  },
})
export function clearPrivateCache() {
  void queryClient.cancelQueries({
    predicate: ({ queryKey }) => ['private', 'guest'].includes(String(queryKey[0])),
  })
  queryClient.removeQueries({
    predicate: ({ queryKey }) => ['private', 'guest'].includes(String(queryKey[0])),
  })
}
