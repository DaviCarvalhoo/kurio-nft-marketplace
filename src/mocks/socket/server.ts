import { ws } from 'msw'
import { SocketIo } from '@mswjs/socket.io-binding'
import { database, subscribeEvents } from '../db/store'

const base = (import.meta.env.VITE_SOCKET_URL || location.origin).replace(/^http/, 'ws')
const link = ws.link(`${base}/socket.io/*`, { protocol: new SocketIo() })

export const socketHandler = link.addEventListener('connection', ({ client }) => {
  const token = new URL(client.url).searchParams.get('token')
  const session = token ? database().sessions[token] : undefined
  if (token && (!session || Date.parse(session.expiresAt) <= Date.now())) {
    client.close(1008, 'Sessão inválida')
    return
  }
  // Each connection joins an in-memory user room. Never broadcast a private event globally.
  const userId = session?.user.id
  const unsubscribe = subscribeEvents((event) => {
    if (event.type === 'order.updated' && event.userId !== userId) return
    if (
      token &&
      (!database().sessions[token] ||
        Date.parse(database().sessions[token].expiresAt) <= Date.now())
    ) {
      client.close(1008, 'Sessão expirada')
      return
    }
    client.send(JSON.stringify([event.type, event]))
  })
  client.addEventListener('close', unsubscribe)
})
