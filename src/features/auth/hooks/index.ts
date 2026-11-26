import { queryOptions, useMutation, useQuery } from '@tanstack/react-query'
import type { Session } from '@/contracts'
import { authApi } from '../api'
import { clearPrivateCache, queryClient } from '@/lib/query-client'
import { keys } from '@/lib/query-keys'
import { disconnectRealtime } from '@/lib/realtime'

export const sessionOptions = queryOptions({
  queryKey: keys.session,
  queryFn: ({ signal }) => authApi.session(signal),
  retry: false,
})
export const useSession = () => useQuery(sessionOptions)
export async function getSession() {
  if (!localStorage.getItem('kurio.token')) return null
  const cached = queryClient.getQueryData<Session | null>(keys.session)
  if (
    cached &&
    cached.token === localStorage.getItem('kurio.token') &&
    Date.parse(cached.expiresAt) > Date.now()
  )
    return cached
  return queryClient.fetchQuery({ ...sessionOptions, staleTime: 0 })
}
async function acceptSession(session: Session) {
  await queryClient.cancelQueries({ queryKey: keys.session })
  disconnectRealtime()
  clearPrivateCache()
  localStorage.setItem('kurio.token', session.token)
  queryClient.setQueryData(keys.session, session)
  // The merge consumed the anonymous cart; a new guest identity starts on logout.
  localStorage.removeItem('kurio.guestCartId')
  window.dispatchEvent(new Event('kurio:auth-changed'))
}
export const useLogin = () => useMutation({ mutationFn: authApi.login, onSuccess: acceptSession })
export const useSignup = () => useMutation({ mutationFn: authApi.signup, onSuccess: acceptSession })
export function endSession() {
  void queryClient.cancelQueries({ queryKey: keys.session })
  disconnectRealtime()
  clearPrivateCache()
  localStorage.removeItem('kurio.token')
  queryClient.setQueryData(keys.session, null)
  window.dispatchEvent(new Event('kurio:auth-changed'))
}
export function useLogout() {
  const { data: session } = useSession()
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      if (localStorage.getItem('kurio.token') === session?.token) endSession()
    },
  })
}
