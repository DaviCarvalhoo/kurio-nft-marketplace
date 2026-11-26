import { sessionSchema, type LoginInput, type SignupInput } from '@/contracts'
import { guestCartId, http } from '@/lib/http'

export const authApi = {
  async session(signal?: AbortSignal) {
    const token = localStorage.getItem('kurio.token')
    if (!token) return null
    const session = sessionSchema.parse((await http.get('/auth/session', { signal })).data)
    if (localStorage.getItem('kurio.token') !== token)
      throw new Error('A sessão mudou durante a consulta.')
    return session
  },
  async login(input: LoginInput) {
    return sessionSchema.parse(
      (await http.post('/auth/login', { ...input, guestCartId: guestCartId() })).data,
    )
  },
  async signup(input: SignupInput) {
    return sessionSchema.parse(
      (await http.post('/auth/signup', { ...input, guestCartId: guestCartId() })).data,
    )
  },
  async logout() {
    await http.post('/auth/logout')
  },
}
