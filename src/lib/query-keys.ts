import type { CatalogSearch } from '@/contracts'
export const keys = {
  session: ['session'] as const,
  catalogs: ['public', 'catalog'] as const,
  catalog: (search: CatalogSearch) => ['public', 'catalog', search] as const,
  nfts: ['public', 'nft'] as const,
  nft: (id: string) => ['public', 'nft', id] as const,
  favorites: (id: string) => ['private', id, 'favorites'] as const,
  cart: (id: string) => [id.startsWith('guest:') ? 'guest' : 'private', id, 'cart'] as const,
  quote: (id: string, version: number, acceptChanges = false) =>
    [id.startsWith('guest:') ? 'guest' : 'private', id, 'quote', version, acceptChanges] as const,
  profile: (id: string) => ['private', id, 'profile'] as const,
  wallets: (id: string) => ['private', id, 'wallets'] as const,
  order: (userId: string, id: string) => ['private', userId, 'order', id] as const,
  orders: (userId: string) => ['private', userId, 'orders'] as const,
}
