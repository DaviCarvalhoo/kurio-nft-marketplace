import { database, save } from './store'
import { fail } from './errors'
import { scenarios } from '../scenarios'
import type { Profile, Session } from '@/contracts'

export function sessionFor(request: Request, required = true): Session | null {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '')
  const session = token ? database().sessions[token] : undefined
  if (token && !session)
    fail(401, 'UNAUTHENTICATED', 'Sessão inválida. Entre novamente para continuar.')
  if (scenarios.get() === 'unauthorized')
    fail(401, 'UNAUTHENTICATED', 'Entre na sua conta para continuar.')
  if (
    session &&
    (Date.parse(session.expiresAt) <= Date.now() || scenarios.get() === 'session-expired')
  ) {
    delete database().sessions[session.token]
    save()
    fail(401, 'SESSION_EXPIRED', 'Sua sessão expirou. Entre novamente para continuar.')
  }
  if (!session && required) fail(401, 'UNAUTHENTICATED', 'Entre na sua conta para continuar.')
  return session ?? null
}
export function createSession(profile: Profile): Session {
  const session = {
    token: crypto.randomUUID(),
    user: profile,
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  }
  database().sessions[session.token] = session
  save()
  return session
}
