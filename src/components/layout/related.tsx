import { useCallback, useEffect, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { catalogSearchDefaults } from '@/contracts'
import { useCatalog } from '@/features/catalog/hooks'
import { NftCard } from './market'
export function Related({
  title,
  collection,
  exclude,
}: {
  title: string
  collection?: string
  exclude?: string
}) {
  const query = useCatalog({ ...catalogSearchDefaults, pageSize: 15 })
  const items =
    query.data?.items
      .filter(
        (nft) =>
          nft.id !== exclude &&
          (!collection || nft.collectionName === collection || nft.collection === collection),
      )
      .sort((a, b) => (a.recommendationRank ?? 100) - (b.recommendationRank ?? 100)) ?? []
  const [ref, api] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    slidesToScroll: 'auto',
  })
  const [selected, setSelected] = useState(0)
  const [snaps, setSnaps] = useState<number[]>([])
  const sync = useCallback(() => {
    if (api) {
      setSelected(api.selectedScrollSnap())
      setSnaps(api.scrollSnapList())
    }
  }, [api])
  useEffect(() => {
    if (!api) return
    sync()
    api.on('select', sync).on('reInit', sync)
    return () => {
      api.off('select', sync).off('reInit', sync)
    }
  }, [api, sync])
  return (
    <section className="related">
      <h2>{title}</h2>
      <div className="carousel" ref={ref}>
        <div className="carousel-track">
          {items.map((nft) => (
            <div className="carousel-slide" key={nft.id}>
              <NftCard nft={nft} />
            </div>
          ))}
        </div>
      </div>
      <div className="carousel-dots">
        {snaps.map((_, i) => (
          <button
            key={i}
            aria-label={`Mostrar grupo ${i + 1}`}
            aria-current={selected === i ? 'true' : undefined}
            onClick={() => api?.scrollTo(i)}
          />
        ))}
      </div>
    </section>
  )
}
