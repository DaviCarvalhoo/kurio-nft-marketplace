import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'
import { socketHandler } from './socket/server'
import { initializeDatabase } from './db/store'
import { clearEventHistory, updateNft } from './db/events'
import { advanceOrder, clearOrderTimers, emitOrder, resumeOrders, setOrderDelay } from './db/orders'
import { scenarios, type Scenario } from './scenarios'
import type { MockEventInput } from '@/contracts'

export interface KurioMocks {
  setScenario: (scenario: Scenario) => void
  getScenario: () => Scenario
  reset: () => Promise<void>
  emit: (event: MockEventInput) => void
  advanceOrder: (orderId: string, status: 'confirmed' | 'declined') => void
  disconnectSocket: () => void
  reconnectSocket: () => void
  setLatency: (milliseconds: number | null) => void
  setOrderDelay: (milliseconds: number) => void
}
export async function startMocks() {
  scenarios.initialize()
  await initializeDatabase()
  const worker = setupWorker(...handlers, socketHandler)
  await worker.start({
    onUnhandledRequest(request, print) {
      if (new URL(request.url).pathname.startsWith('/api/')) print.warning()
    },
    quiet: true,
  })
  resumeOrders()
  window.__kurioMocks = {
    setScenario: (value) => scenarios.set(value),
    getScenario: scenarios.get,
    async reset() {
      clearOrderTimers()
      clearEventHistory()
      setOrderDelay(1800)
      scenarios.reset()
      window.__kurioRealtime?.disconnect()
      for (const key of Object.keys(localStorage))
        if (key.startsWith('kurio.') && key !== 'kurio.scenario') localStorage.removeItem(key)
      for (const key of Object.keys(sessionStorage))
        if (key.startsWith('kurio.')) sessionStorage.removeItem(key)
      await initializeDatabase(true)
      window.dispatchEvent(new Event('kurio:reset'))
    },
    emit(event) {
      if (event.type === 'nft.updated') updateNft(event)
      else emitOrder(event)
    },
    advanceOrder: (id, status) => {
      advanceOrder(id, status)
    },
    disconnectSocket: () => window.__kurioRealtime?.disconnect(),
    reconnectSocket: () => window.__kurioRealtime?.reconnect(),
    setLatency: scenarios.setLatency,
    setOrderDelay,
  }
}
