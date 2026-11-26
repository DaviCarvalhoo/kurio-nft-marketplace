import { http } from 'msw'
import Big from 'big.js'
import { catalogSearchSchema, type Catalog } from '@/contracts'
import { database, save } from '../db/store'
import { fail } from '../db/errors'
import { sessionFor } from '../db/session'
import { scenarios } from '../scenarios'
import { endpoint } from './http'

export const catalogHandlers = [
  http.get(
    '/api/nfts',
    endpoint((request) => {
      const search = new URL(request.url).searchParams
      const filters = catalogSearchSchema.parse({
        ...Object.fromEntries(search),
        collections: search.getAll('collections'),
        networks: search.getAll('networks'),
      })
      let items = [...database().nfts]
      const facets: Catalog['facets'] = { collections: {}, networks: {} }
      for (const nft of items) {
        facets.collections[nft.collection] = (facets.collections[nft.collection] ?? 0) + 1
        facets.networks[nft.network] = (facets.networks[nft.network] ?? 0) + 1
      }
      const normalized = (value: string) =>
        value
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLocaleLowerCase('pt-BR')
      items = items.filter(
        (nft) =>
          (!filters.q ||
            normalized(`${nft.name} ${nft.creator} ${nft.collection}`).includes(
              normalized(filters.q),
            )) &&
          (!filters.collections.length || filters.collections.includes(nft.collection)) &&
          (!filters.networks.length || filters.networks.includes(nft.network)) &&
          (!filters.minPrice || new Big(nft.editions[0].priceEth).gte(filters.minPrice)) &&
          (!filters.maxPrice || new Big(nft.editions[0].priceEth).lte(filters.maxPrice)) &&
          (filters.tab !== 'new' || nft.createdAt >= '2026-11-12') &&
          (filters.tab !== 'trending' || nft.popularity >= 600),
      )
      items.sort((a, b) =>
        filters.sort === 'price-asc'
          ? new Big(a.editions[0].priceEth).cmp(b.editions[0].priceEth)
          : filters.sort === 'price-desc'
            ? new Big(b.editions[0].priceEth).cmp(a.editions[0].priceEth)
            : filters.sort === 'popular'
              ? b.popularity - a.popularity
              : b.createdAt.localeCompare(a.createdAt),
      )
      if (scenarios.get() === 'empty') items = []
      const total = items.length
      return {
        items: items.slice((filters.page - 1) * filters.pageSize, filters.page * filters.pageSize),
        total,
        page: filters.page,
        pageSize: filters.pageSize,
        pages: Math.ceil(total / filters.pageSize),
        facets,
      }
    }),
  ),
  http.get(
    '/api/nfts/:nftId',
    endpoint((_, params) => {
      const nft = database().nfts.find(
        (value) => value.id === params.nftId || value.slug === params.nftId,
      )
      if (!nft) fail(404, 'NOT_FOUND', 'NFT não encontrado.')
      return nft
    }),
  ),
  http.get(
    '/api/favorites',
    endpoint((request) => {
      const userId = sessionFor(request)!.user.id
      return { userId, nftIds: database().favorites[userId] ?? [] }
    }),
  ),
  http.put(
    '/api/favorites/:nftId',
    endpoint((request, params) => {
      const userId = sessionFor(request)!.user.id
      if (!database().nfts.some((value) => value.id === params.nftId))
        fail(404, 'NOT_FOUND', 'NFT não encontrado.')
      const ids = new Set(database().favorites[userId] ?? [])
      ids.add(String(params.nftId))
      database().favorites[userId] = [...ids]
      save()
      return { userId, nftIds: [...ids] }
    }),
  ),
  http.delete(
    '/api/favorites/:nftId',
    endpoint((request, params) => {
      const userId = sessionFor(request)!.user.id
      const nftIds = (database().favorites[userId] ?? []).filter((id) => id !== params.nftId)
      database().favorites[userId] = nftIds
      save()
      return { userId, nftIds }
    }),
  ),
]
