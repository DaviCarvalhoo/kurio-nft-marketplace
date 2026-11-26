import { z } from 'zod'
import { ethSchema, networkSchema } from './common'

export const collections = [
  'Arte digital',
  'Fotografia',
  'Música',
  'Arte 3D',
  'Colecionáveis',
  'Generativa',
  'Jogos',
  'Assinaturas',
  'Utilidade',
] as const
export const collectionSchema = z.enum(collections)
export const editionSchema = z.object({
  id: z.string(),
  label: z.string(),
  priceEth: ethSchema,
  previousPriceEth: ethSchema.optional(),
  available: z.number().int().nonnegative(),
  maxPerOrder: z.number().int().positive(),
})
export const nftSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  collection: collectionSchema,
  network: networkSchema,
  creator: z.string(),
  description: z.string(),
  shortDescription: z.string().optional(),
  images: z.array(z.object({ src: z.string(), alt: z.string() })).min(1),
  editions: z.array(editionSchema).min(1),
  version: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  popularity: z.number().int().nonnegative(),
  tokenId: z.string().optional(),
  collectionName: z.string().optional(),
  attributes: z.array(z.string()).optional(),
  rating: z.string().optional(),
  reviewCount: z.number().int().optional(),
  recommendationRank: z.number().int().optional(),
})
const arraySearch = z.preprocess(
  (value) => (typeof value === 'string' ? [value] : value),
  z.array(z.string()).default([]),
)
export const catalogSearchSchema = z.object({
  q: z.string().max(200).catch('').default(''),
  collections: arraySearch.pipe(z.array(collectionSchema)).catch([]).default([]),
  networks: arraySearch.pipe(z.array(networkSchema)).catch([]).default([]),
  minPrice: ethSchema.optional().catch(undefined),
  maxPrice: ethSchema.optional().catch(undefined),
  sort: z.enum(['recent', 'price-asc', 'price-desc', 'popular']).catch('recent').default('recent'),
  tab: z.enum(['all', 'new', 'trending']).catch('all').default('all'),
  page: z.coerce.number().int().min(1).catch(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).catch(9).default(9),
})
export const catalogSchema = z.object({
  items: z.array(nftSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  pages: z.number().int(),
  facets: z.object({
    collections: z.record(z.string(), z.number()),
    networks: z.record(z.string(), z.number()),
  }),
})
export const favoritesSchema = z.object({ userId: z.string(), nftIds: z.array(z.string()) })
export type Nft = z.infer<typeof nftSchema>
export type CatalogSearch = z.infer<typeof catalogSearchSchema>
export type Catalog = z.infer<typeof catalogSchema>
export type Favorites = z.infer<typeof favoritesSchema>
export const catalogSearchDefaults = catalogSearchSchema.parse({})
