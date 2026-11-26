import { http } from 'msw'
import { loginSchema, passwordChangeSchema, profileUpdateSchema, signupSchema } from '@/contracts'
import { database, hashPassword, save } from '../db/store'
import { fail, parse } from '../db/errors'
import { createSession, sessionFor } from '../db/session'
import { mergeGuestCart } from '../db/cart'
import { endpoint } from './http'
import { scenarios } from '../scenarios'

export const authHandlers = [
  http.post(
    '/api/auth/signup',
    endpoint(async (request) => {
      const body = parse(signupSchema, await request.json())
      if (
        scenarios.get() === 'signup-conflict' ||
        database().users.some(({ profile }) => profile.email.toLowerCase() === body.email)
      )
        fail(409, 'CONFLICT', 'Este e-mail já está cadastrado.', {
          email: ['Use outro e-mail ou entre na conta existente.'],
        })
      const salt = crypto.randomUUID()
      if (
        body.username &&
        database().users.some(
          ({ profile }) => profile.username?.toLowerCase() === body.username!.toLowerCase(),
        )
      )
        fail(409, 'CONFLICT', 'Este nome de usuário já está cadastrado.', {
          username: ['Escolha outro nome de usuário.'],
        })
      const passwordHash = await hashPassword(body.password, salt)
      if (database().users.some(({ profile }) => profile.email.toLowerCase() === body.email))
        fail(409, 'CONFLICT', 'Este e-mail já está cadastrado.')
      const profile = {
        id: crypto.randomUUID(),
        name: body.name,
        email: body.email,
        bio: '',
        avatar: '',
        username: body.username ?? body.name,
        ens: '',
        walletAlias: '',
        version: 1,
      }
      database().users.push({ profile, salt, passwordHash })
      database().favorites[profile.id] = []
      mergeGuestCart(profile.id, body.guestCartId)
      return createSession(profile)
    }, 201),
  ),
  http.post(
    '/api/auth/login',
    endpoint(async (request) => {
      const body = parse(loginSchema, await request.json())
      const user = database().users.find(
        ({ profile }) => profile.email.toLowerCase() === body.email,
      )
      if (!user || (await hashPassword(body.password, user.salt)) !== user.passwordHash)
        fail(401, 'UNAUTHENTICATED', 'E-mail ou senha incorretos.')
      mergeGuestCart(user.profile.id, body.guestCartId)
      return createSession(user.profile)
    }),
  ),
  http.get(
    '/api/auth/session',
    endpoint((request) => sessionFor(request)),
  ),
  http.post(
    '/api/auth/logout',
    endpoint((request) => {
      const token = request.headers.get('Authorization')?.replace(/^Bearer /, '')
      if (token) delete database().sessions[token]
      save()
      return { ok: true }
    }),
  ),
  http.post(
    '/api/auth/expire',
    endpoint((request) => {
      const session = sessionFor(request)!
      database().sessions[session.token].expiresAt = new Date(0).toISOString()
      save()
      return { ok: true }
    }),
  ),
  http.get(
    '/api/profile',
    endpoint((request) => sessionFor(request)!.user),
  ),
  http.patch(
    '/api/profile',
    endpoint(async (request) => {
      const session = sessionFor(request)!
      const body = parse(profileUpdateSchema, await request.json())
      if (body.avatar && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(body.avatar))
        fail(422, 'VALIDATION', 'Use uma imagem PNG, JPEG ou WebP.', {
          avatar: ['Formato de avatar inválido.'],
        })
      if (
        database().users.some(
          ({ profile }) =>
            profile.id !== session.user.id &&
            profile.email.toLowerCase() === body.email.toLowerCase(),
        )
      )
        fail(409, 'CONFLICT', 'Este e-mail já está em uso.', {
          email: ['Este e-mail já está em uso.'],
        })
      const user = database().users.find(({ profile }) => profile.id === session.user.id)!
      if (
        body.username &&
        database().users.some(
          ({ profile }) =>
            profile.id !== session.user.id &&
            profile.username?.toLowerCase() === body.username!.toLowerCase(),
        )
      )
        fail(409, 'CONFLICT', 'Este nome de usuário já está em uso.', {
          username: ['Escolha outro nome de usuário.'],
        })
      user.profile = {
        ...user.profile,
        ...body,
        email: body.email.toLowerCase(),
        version: user.profile.version + 1,
      }
      Object.values(database().sessions)
        .filter((value) => value.user.id === user.profile.id)
        .forEach((value) => {
          value.user = user.profile
        })
      save()
      return user.profile
    }),
  ),
  http.put(
    '/api/profile/password',
    endpoint(async (request) => {
      const session = sessionFor(request)!
      const body = parse(passwordChangeSchema, await request.json())
      const user = database().users.find(({ profile }) => profile.id === session.user.id)!
      if ((await hashPassword(body.currentPassword, user.salt)) !== user.passwordHash)
        fail(422, 'VALIDATION', 'Senha atual incorreta.', {
          currentPassword: ['Senha atual incorreta.'],
        })
      user.salt = crypto.randomUUID()
      user.passwordHash = await hashPassword(body.newPassword, user.salt)
      save()
      return { ok: true }
    }),
  ),
]
