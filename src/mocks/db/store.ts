import type { Cart, Nft, Order, Profile, Quote, RealtimeEvent, Session, Wallet } from '@/contracts'
import { createCatalog } from '../fixtures/catalog'

export interface StoredUser {
  profile: Profile
  salt: string
  passwordHash: string
}
export interface Database {
  schemaVersion: 1
  nfts: Nft[]
  users: StoredUser[]
  sessions: Record<string, Session>
  carts: Record<string, Cart>
  favorites: Record<string, string[]>
  wallets: Wallet[]
  quotes: Record<string, { userId: string | null; quote: Quote }>
  orders: Order[]
  attempts: Record<string, { fingerprint: string; orderId: string }>
}
const storageKey = 'kurio.db.v1'
let db: Database
const listeners = new Set<(event: RealtimeEvent) => void>()
export const subscribeEvents = (listener: (event: RealtimeEvent) => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export const broadcast = (event: RealtimeEvent) => listeners.forEach((listener) => listener(event))
export const database = () => db
export const save = () => localStorage.setItem(storageKey, JSON.stringify(db))

export async function hashPassword(password: string, salt: string) {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${salt}:${password}`),
  )
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function initializeDatabase(force = false) {
  if (!force) {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Database | null
      if (value?.schemaVersion === 1) {
        db = value
        return
      }
    } catch {
      localStorage.removeItem(storageKey)
    }
  }
  const users = await Promise.all(
    ['ana', 'bruno'].map(async (name) => {
      const salt = `kurio-fixture-${name}-2026`
      return {
        profile: {
          id: name,
          name: name === 'ana' ? 'Ana Silva' : 'Bruno Costa',
          email: `${name}@kurio.dev`,
          bio: '',
          avatar: '',
          username: name,
          ens: '',
          walletAlias: 'Principal',
          version: 1,
        },
        salt,
        passwordHash: await hashPassword('Kurio@123', salt),
      }
    }),
  )
  db = {
    schemaVersion: 1,
    nfts: createCatalog(),
    users,
    sessions: {},
    carts: {},
    favorites: { ana: [], bruno: [] },
    wallets: users.map(({ profile }, index) => ({
      id: `wallet-${profile.id}`,
      userId: profile.id,
      kind: 'primary',
      label: 'Carteira principal',
      address: `0x${String(index + 1).repeat(40)}`,
      network: 'Ethereum',
      provider: 'MetaMask',
      version: 1,
    })),
    quotes: {},
    orders: [],
    attempts: {},
  }
  save()
}
