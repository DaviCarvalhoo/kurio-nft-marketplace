import { ws } from 'msw'
import { toSocketIo } from '@mswjs/socket.io-binding'
import { database, subscribeEvents } from '../db/store'

const base = (import.meta.env.VITE_SOCKET_URL || location.origin).replace(/^http/, 'ws')
// MSW 2.15 strips the /socket.io/ prefix before matching WebSocket handlers.
const link = ws.link(`${base}/`)

export const socketHandler = link.addEventListener('connection', (connection) => {
  const { client } = connection
  const token = new URL(client.url).searchParams.get('token')
  const session = token ? database().sessions[token] : undefined
  if (token && (!session || Date.parse(session.expiresAt) <= Date.now())) {
    client.close(1008, 'Sessão inválida')
    return
  }
  // Each connection joins an in-memory user room. Never broadcast a private event globally.
  const userId = session?.user.id
  const io = toSocketIo(connection)
  // The binding sends the handshake but does not schedule Engine.IO heartbeats.
  const heartbeat = setInterval(() => client.send('2'), 25_000)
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
    io.client.emit(event.type, event)
  })
  client.addEventListener('close', () => {
    clearInterval(heartbeat)
    unsubscribe()
  })
})
