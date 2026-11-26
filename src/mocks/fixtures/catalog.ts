import type { Nft, Network } from '@/contracts'
import { collections } from '@/contracts'
import Big from 'big.js'

export function createCatalog(): Nft[] {
  let seed = 2026
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const names = ['Emerald Ape #042', 'Sage Nomad #009', 'Neon Vessel #552', 'Golden Beat #207']
  const networks: Network[] = ['Ethereum', 'Polygon', 'Solana']
  return Array.from({ length: 72 }, (_, index) => {
    const number = index + 1
    const priceEth =
      index === 0 ? '1.19' : new Big(String(2 + Math.floor(random() * 1228))).div(100).toFixed(2)
    return {
      id: `nft-${number}`,
      slug: `kurio-edition-${number}`,
      name:
        index < 4
          ? names[index]
          : `${['Cosmic Bloom', 'Violet Nomad', 'Ivory Baron', 'Golden Signal'][index % 4]} #${String(number).padStart(3, '0')}`,
      collection: collections[index % 9],
      network: networks[Math.floor(index / 9) % 3],
      creator: ['Estúdio Kurio', 'Marina Luz', 'Coletivo Gênesis', 'Lucas Terra'][index % 4],
      description:
        'Uma edição de arte digital selecionada pela Kurio. Explore os detalhes, escolha sua edição e comece sua coleção. Este NFT integra uma simulação; nenhuma transação real é realizada.',
      images: [
        {
          src: `nft-${(index % 4) + 1}`,
          alt: `Retrato digital da coleção ${names[index % 4].split(' #')[0]}`,
        },
      ],
      editions: [
        {
          id: 'standard',
          label: index % 11 === 0 && index !== 0 ? 'Edição única' : 'Edição original',
          priceEth,
          ...(index % 3 === 2
            ? { previousPriceEth: new Big(priceEth).plus('0.3').toFixed(2) }
            : {}),
          available: index % 13 === 12 ? 0 : index % 11 === 0 && index !== 0 ? 1 : 8 + (index % 12),
          maxPerOrder: index % 11 === 0 && index !== 0 ? 1 : 5,
        },
        ...(index % 5 === 0
          ? [
              {
                id: 'genesis',
                label: 'Gênesis',
                priceEth: new Big(priceEth).plus('1').toFixed(2),
                available: index === 0 ? 3 : 0,
                maxPerOrder: 1,
              },
            ]
          : []),
      ],
      version: 1,
      createdAt: new Date(Date.UTC(2026, 10, 26) - index * 86_400_000).toISOString(),
      popularity: Math.floor(random() * 1000),
    }
  })
}
