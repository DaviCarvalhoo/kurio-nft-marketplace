import { catalogSchema, nftSchema, type CatalogSearch } from '@/contracts'
import { http } from '@/lib/http'
export const catalogApi = {
  async list(search: CatalogSearch, signal?: AbortSignal) {
    return catalogSchema.parse((await http.get('/nfts', { params: search, signal })).data)
  },
  async detail(id: string, signal?: AbortSignal) {
    return nftSchema.parse((await http.get(`/nfts/${encodeURIComponent(id)}`, { signal })).data)
  },
}
