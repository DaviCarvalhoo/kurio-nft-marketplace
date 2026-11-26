import axios from 'axios'
import { apiErrorSchema } from '@/contracts'

export function guestCartId() {
  let id = localStorage.getItem('kurio.guestCartId')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('kurio.guestCartId', id)
  }
  return id
}
export const http = axios.create({
  baseURL: '/api',
  timeout: Number(import.meta.env.VITE_HTTP_TIMEOUT) || 8000,
  paramsSerializer: { indexes: null },
})
http.interceptors.request.use((config) => {
  const token = localStorage.getItem('kurio.token')
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  config.headers.set('X-Guest-Cart-Id', guestCartId())
  return config
})
http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const body = apiErrorSchema.safeParse(error.response?.data)
      const sentToken = error.config?.headers.get('Authorization')
      const currentToken = localStorage.getItem('kurio.token')
      if (
        body.success &&
        ['SESSION_EXPIRED', 'UNAUTHENTICATED'].includes(body.data.code) &&
        currentToken &&
        sentToken === `Bearer ${currentToken}` &&
        !error.config?.url?.match(/auth\/(login|signup)/)
      ) {
        localStorage.removeItem('kurio.token')
        window.dispatchEvent(new Event('kurio:session-expired'))
      }
    }
    return Promise.reject(error)
  },
)
export function errorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = apiErrorSchema.safeParse(error.response?.data)
    if (body.success) return body.data.message
    if (error.code === 'ECONNABORTED')
      return 'A resposta demorou. Tente recuperar a mesma operação.'
    if (!error.response) return 'Sem conexão. Verifique a rede e tente novamente.'
  }
  return error instanceof Error ? error.message : 'Não foi possível concluir a operação.'
}
export function fieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error)) return {}
  const body = apiErrorSchema.safeParse(error.response?.data)
  if (!body.success || !body.data.fieldErrors) return {}
  return Object.fromEntries(
    Object.entries(body.data.fieldErrors).map(([field, messages]) => [field, messages[0] ?? '']),
  )
}
/** Copia os erros de campo devolvidos pela API para o react-hook-form. */
export function applyFieldErrors(
  error: unknown,
  setError: (name: never, error: { type: string; message: string }) => void,
  rename: Record<string, string> = {},
) {
  for (const [field, message] of Object.entries(fieldErrors(error)))
    setError((rename[field] ?? field) as never, { type: 'server', message })
}
