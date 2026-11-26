import { redirect } from '@tanstack/react-router'
import axios from 'axios'
import { getSession } from '@/features/auth/hooks'

export async function requireAuth({ location }: { location: { href: string } }) {
  try {
    const session = await getSession()
    if (session) return { session }
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) throw error
  }
  throw redirect({ to: '/entrar', search: { redirect: location.href } })
}
