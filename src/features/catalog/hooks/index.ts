import { useQuery } from '@tanstack/react-query'
import type { CatalogSearch } from '@/contracts'
import { keys } from '@/lib/query-keys'
import { catalogApi } from '../api'
export const useCatalog = (search: CatalogSearch) =>
  useQuery({
    queryKey: keys.catalog(search),
    queryFn: ({ signal }) => catalogApi.list(search, signal),
  })
export const useNft = (id: string, enabled = true) =>
  useQuery({
    queryKey: keys.nft(id),
    queryFn: ({ signal }) => catalogApi.detail(id, signal),
    enabled,
  })
