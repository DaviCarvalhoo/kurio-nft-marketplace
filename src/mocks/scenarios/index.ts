import { z } from 'zod'

export const scenarioNames = [
  'default',
  'empty',
  'slow',
  'variable-latency',
  'offline',
  'http-500',
  'http-4xx',
  'session-expired',
  'unauthorized',
  'signup-conflict',
  'coupon-expired',
  'price-change-during-checkout',
  'sold-out-during-checkout',
  'order-timeout',
  'payment-declined',
] as const
export const scenarioSchema = z.enum(scenarioNames)
export type Scenario = z.infer<typeof scenarioSchema>
let scenario: Scenario = 'default'
let latency: number | null = null
let requestCount = 0
const fired = new Set<string>()
const timers = new Set<ReturnType<typeof setTimeout>>()

export const scenarios = {
  initialize() {
    const value =
      new URLSearchParams(location.search).get('scenario') ?? localStorage.getItem('kurio.scenario')
    scenario = scenarioSchema.safeParse(value).success ? scenarioSchema.parse(value) : 'default'
    localStorage.setItem('kurio.scenario', scenario)
  },
  get: () => scenario,
  set(value: Scenario) {
    scenario = scenarioSchema.parse(value)
    localStorage.setItem('kurio.scenario', scenario)
    requestCount = 0
    fired.clear()
    timers.forEach(clearTimeout)
    timers.clear()
  },
  setLatency(value: number | null) {
    latency = value === null ? null : Math.max(0, Math.min(60_000, value))
  },
  delay() {
    requestCount++
    return (
      latency ??
      (scenario === 'slow'
        ? 2500
        : scenario === 'variable-latency'
          ? requestCount % 2
            ? 1800
            : 80
          : 100)
    )
  },
  once(key: string) {
    if (fired.has(key)) return false
    fired.add(key)
    return true
  },
  schedule(callback: () => void, milliseconds: number) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      callback()
    }, milliseconds)
    timers.add(timer)
  },
  reset() {
    latency = null
    this.set('default')
  },
}
