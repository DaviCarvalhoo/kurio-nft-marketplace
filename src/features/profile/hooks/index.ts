import { useMutation, useQuery } from '@tanstack/react-query'
import { profileSchema, type Profile, type Session } from '@/contracts'
import { http } from '@/lib/http'
import { queryClient } from '@/lib/query-client'
import { keys } from '@/lib/query-keys'
import { useSession } from '@/features/auth/hooks'

export function useProfile() {
  const { data: session } = useSession()
  const id = session?.user.id ?? ''
  return useQuery({
    queryKey: keys.profile(id),
    enabled: Boolean(id),
    queryFn: async ({ signal }) =>
      profileSchema.parse((await http.get('/profile', { signal })).data),
  })
}
export function useUpdateProfile() {
  const { data: session } = useSession()
  return useMutation({
    mutationFn: async (profile: Omit<Profile, 'id' | 'version'>) =>
      profileSchema.parse((await http.patch('/profile', profile)).data),
    onSuccess: (profile) => {
      if (localStorage.getItem('kurio.token') !== session?.token) return
      queryClient.setQueryData(keys.profile(profile.id), profile)
      queryClient.setQueryData<Session | null>(keys.session, (previous) =>
        previous ? { ...previous, user: profile } : null,
      )
    },
  })
}
export const useChangePassword = () =>
  useMutation({
    mutationFn: async (body: { currentPassword: string; newPassword: string }) => {
      await http.put('/profile/password', body)
    },
  })
