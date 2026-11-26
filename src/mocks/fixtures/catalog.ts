import type { Nft, Network } from '@/contracts'
import { collections } from '@/contracts'
import Big from 'big.js'

export function createCatalog(): Nft[] {
  let seed = 2026
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const names = [
    'Emerald Ape #042',
    'Sage Nomad #009',
    'Neon Vessel #552',
    'Cosmic Bloom #118',
    'Violet Nomad #314',
    'Ivory Baron #088',
    'Golden Beat #207',
    'Golden Frequency #071',
    'Golden Signal #160',
  ]
  const prices = ['1.19', '1.69', '1.99', '1.29', '1.39', '1.79', '0.99', '0.59', '0.39']
  const arts = [3, 1, 2, 1, 1, 2, 4, 4, 4]
  const networks: Network[] = ['Ethereum', 'Polygon', 'Solana']
  return Array.from({ length: 72 }, (_, index) => {
    const number = index + 1
    const priceEth =
      index < 9
        ? prices[index]
        : new Big(String(2 + Math.floor(random() * 1228))).div(100).toFixed(2)
    return {
      id: `nft-${number}`,
      slug: `kurio-edition-${number}`,
      name:
        index < 9
          ? names[index]
          : `${['Cosmic Bloom', 'Violet Nomad', 'Ivory Baron', 'Golden Signal'][index % 4]} #${String(number).padStart(3, '0')}`,
      collection: collections[index % 9],
      network: networks[Math.floor(index / 9) % 3],
      creator: ['Estúdio Kurio', 'Marina Luz', 'Coletivo Gênesis', 'Lucas Terra'][index % 4],
      description:
        'Um colecionável digital finalizado à mão da coleção Kurio Editions, verificado na rede, com arte desbloqueável e acesso para colecionadores.',
      shortDescription: `Um colecionável digital 1/50 finalizado à mão da coleção Kurio Editions, verificado na ${networks[Math.floor(index / 9) % 3]}.`,
      tokenId:
        index < 9 ? names[index].split('#')[1].padStart(4, '0') : String(number).padStart(4, '0'),
      collectionName: 'Kurio Apes',
      attributes: index === 0 ? ['Óculos', 'Esmeralda', 'Raro'] : ['Retrato', 'Kurio Editions'],
      rating: '4.8',
      reviewCount: 19,
      recommendationRank: [3, 4, 5, 6, 8].includes(index)
        ? [3, 4, 5, 6, 8].indexOf(index)
        : index + 10,
      images: [
        {
          src: `nft-${index < 9 ? arts[index] : (index % 4) + 1}`,
          alt: `Retrato digital da coleção ${names[index % 4].split(' #')[0]}`,
        },
      ],
      editions: [
        {
          id: 'standard',
          label: index % 11 === 0 && index !== 0 ? '1/1' : '1/50',
          priceEth,
          ...(index === 2 || (index > 8 && index % 3 === 2)
            ? { previousPriceEth: new Big(priceEth).plus('0.3').toFixed(2) }
            : {}),
          available: index % 13 === 12 ? 0 : index % 11 === 0 && index !== 0 ? 1 : 8 + (index % 12),
          maxPerOrder: index % 11 === 0 && index !== 0 ? 1 : 5,
        },
        ...(index % 5 === 0
          ? [
              {
                id: 'genesis',
                label: '1/10',
                priceEth: new Big(priceEth).plus('1').toFixed(2),
                available: index === 0 ? 3 : 0,
                maxPerOrder: 1,
              },
            ]
          : []),
        ...(index === 0
          ? [
              { id: 'unique', label: '1/1', priceEth: '5.19', available: 0, maxPerOrder: 1 },
              { id: 'open', label: 'ABERTA', priceEth: '0.99', available: 50, maxPerOrder: 5 },
            ]
          : []),
      ],
      version: 1,
      createdAt: new Date(Date.UTC(2026, 10, 26) - index * 86_400_000).toISOString(),
      popularity: Math.floor(random() * 1000),
    }
  })
}
