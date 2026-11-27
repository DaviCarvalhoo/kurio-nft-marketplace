import { Link, useNavigate } from '@tanstack/react-router'
import { Fragment, useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react'
import { collections, catalogSearchDefaults, type CatalogSearch } from '@/contracts'
import { useCatalog } from '../hooks'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Failure, Loading } from '@/components/layout/feedback'
import { NftCard, NftImage } from '@/components/layout/market'
import { editorialNotice } from '@/lib/notices'
import { moveSelection } from '@/lib/keyboard'

export function HomePage({ search }: { search: CatalogSearch }) {
  const catalog = useCatalog(search)
  const featured = useCatalog({ ...catalogSearchDefaults, pageSize: 9 })
  const navigate = useNavigate()
  const [drawer, setDrawer] = useState(false)
  const filterTrigger = useRef<HTMLButtonElement>(null)
  const [q, setQ] = useState(search.q)
  const homeSearchTimer = useRef<number | undefined>(undefined)
  const [range, setRange] = useState([
    Number(search.minPrice ?? '0.02'),
    Number(search.maxPrice ?? '12.30'),
  ])
  useEffect(() => {
    window.clearTimeout(homeSearchTimer.current)
    setQ(search.q)
    return () => window.clearTimeout(homeSearchTimer.current)
  }, [search])
  useEffect(() => {
    setRange([Number(search.minPrice ?? '0.02'), Number(search.maxPrice ?? '12.30')])
  }, [search.minPrice, search.maxPrice])
  const update = (patch: Partial<CatalogSearch>) => {
    void navigate({ to: '/', search: { ...search, ...patch, page: patch.page ?? 1 } })
  }
  const slides = featured.data?.items.slice(0, 3) ?? []
  const secondary = featured.data?.items[1]
  const [slide, setSlide] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)
  const [heroStopped, setHeroStopped] = useState(false)
  useEffect(() => {
    if (slides.length < 2 || heroPaused || heroStopped) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setSlide((current) => (current + 1) % slides.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [slides.length, heroPaused, heroStopped])
  const filters = (
    <>
      <div className="filter-panel">
        <fieldset>
          <legend>Coleções</legend>
          {collections.map((collection) => (
            <label className="filter-option" key={collection}>
              <input
                type="checkbox"
                aria-label={collection}
                checked={search.collections.includes(collection)}
                onChange={(e) =>
                  update({
                    collections: e.target.checked
                      ? [...search.collections, collection]
                      : search.collections.filter((x) => x !== collection),
                  })
                }
              />
              <span>{collection}</span>
              <b>({catalog.data?.facets.collections[collection] ?? '–'})</b>
            </label>
          ))}
        </fieldset>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            update({ minPrice: String(range[0]), maxPrice: String(range[1]) })
          }}
        >
          <h3>Faixa de preço</h3>
          <Slider min={0.02} max={12.3} step={0.01} value={range} onValueChange={setRange} />
          <p>
            Preço: {range[0].toFixed(2).replace('.', ',')} - {range[1].toFixed(2).replace('.', ',')}{' '}
            ETH
          </p>
          <Button type="submit" size="sm">
            Aplicar
          </Button>
        </form>
        <fieldset>
          <legend>Rede</legend>
          {(['Ethereum', 'Polygon', 'Solana'] as const).map((network) => (
            <label key={network} className="filter-option">
              <input
                type="checkbox"
                aria-label={network}
                checked={search.networks.includes(network)}
                onChange={(e) =>
                  update({
                    networks: e.target.checked
                      ? [...search.networks, network]
                      : search.networks.filter((x) => x !== network),
                  })
                }
              />
              <span>{network}</span>
              <span>({catalog.data?.facets.networks[network] ?? '–'})</span>
            </label>
          ))}
        </fieldset>
        <div className="mobile-sort">
          <label htmlFor="mobile-sort">Ordenar por</label>
          <select
            id="mobile-sort"
            value={search.sort}
            onChange={(event) => update({ sort: event.target.value as CatalogSearch['sort'] })}
          >
            <option value="recent">Listados recentemente</option>
            <option value="price-asc">Menor preço</option>
            <option value="price-desc">Maior preço</option>
            <option value="popular">Popularidade</option>
          </select>
        </div>
        {(search.collections.length > 0 ||
          search.networks.length > 0 ||
          search.minPrice ||
          search.maxPrice ||
          search.q) && (
          <button
            className="text-text-accent"
            onClick={() => {
              window.clearTimeout(homeSearchTimer.current)
              setQ(catalogSearchDefaults.q)
              setRange([0.02, 12.3])
              void navigate({ to: '/', search: { ...catalogSearchDefaults } })
            }}
          >
            Limpar filtros
          </button>
        )}
      </div>
      {secondary && (
        <Link className="featured-banner" to="/nft/$nftId" params={{ nftId: secondary.id }}>
          <h3>NFT EM DESTAQUE</h3>
          <strong>OFERTA LIMITADA</strong>
          <NftImage
            asset={secondary.images[0].src}
            alt={secondary.name + ' — ' + secondary.collection}
          />
        </Link>
      )}
    </>
  )
  return (
    <>
      <form
        className="mobile-search"
        onSubmit={(e) => {
          e.preventDefault()
          window.clearTimeout(homeSearchTimer.current)
          update({ q })
        }}
      >
        <div>
          <Search size={21} />
          <input
            aria-label="Buscar NFTs"
            placeholder="Explorar coleções"
            value={q}
            onChange={(e) => {
              const value = e.target.value
              setQ(value)
              window.clearTimeout(homeSearchTimer.current)
              homeSearchTimer.current = window.setTimeout(() => update({ q: value }), 350)
            }}
          />
          <button type="submit" className="sr-only">
            Buscar
          </button>
        </div>
        <button
          ref={filterTrigger}
          type="button"
          aria-label="Abrir filtros"
          onClick={() => setDrawer(true)}
        >
          <SlidersHorizontal size={24} />
        </button>
      </form>
      <section
        className="home-hero"
        aria-roledescription="carrossel"
        aria-label="NFTs em destaque"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        onFocus={() => setHeroPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHeroPaused(false)
        }}
      >
        <div className="hero-copy">
          <p className="hero-welcome">Bem-vindo à Kurio</p>
          <h1>
            <span className="desktop-copy">
              SEJA DONO DO FUTURO
              <br /> DA ARTE DIGITAL
            </span>
            <span className="mobile-copy">
              SEJA DONO DA
              <br /> CULTURA DIGITAL
            </span>
          </h1>
          <p className="hero-description">
            <span className="desktop-copy">
              Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte
              digital rara, apoie artistas e tenha uma parte da cultura da internet.
            </span>
            <span className="mobile-copy">
              Descubra NFTs selecionados de criadores do mundo todo.
            </span>
          </p>
          <Button asChild>
            <a href="#catalogo">
              EXPLORAR <ArrowRight className="mobile-copy" size={18} />
            </a>
          </Button>
        </div>
        <div className="hero-art">
          {slides.length ? (
            slides.map((nft, i) => (
              <div
                key={nft.id}
                className={'hero-slide' + (i === slide ? ' is-active' : '')}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} de ${slides.length}`}
                aria-hidden={i !== slide}
              >
                <NftImage
                  asset={nft.images[0].src}
                  alt={nft.name + ' — ' + nft.collection}
                  high
                  priority={i === 0}
                />
                {(() => {
                  const inset = featured.data?.items[i + 3]
                  return (
                    inset && (
                      <NftImage
                        className="hero-inset"
                        asset={inset.images[0].src}
                        alt=""
                        aria-hidden="true"
                      />
                    )
                  )
                })()}
              </div>
            ))
          ) : (
            <div className="shimmer aspect-square" />
          )}
        </div>
        <div className="hero-dots">
          {slides.map((nft, i) => (
            <button
              key={nft.id}
              type="button"
              aria-label={`Mostrar destaque ${i + 1}: ${nft.name}`}
              aria-current={i === slide}
              onClick={() => {
                setSlide(i)
                setHeroStopped(true)
              }}
            />
          ))}
          {slides.length > 1 && (
            <button
              type="button"
              className="hero-pause sr-only-focusable"
              onClick={() => setHeroStopped((stopped) => !stopped)}
            >
              {heroStopped ? 'Retomar destaques' : 'Pausar destaques'}
            </button>
          )}
        </div>
      </section>
      <section id="catalogo" className="catalog-layout">
        <h2 className="sr-only">Explore o catálogo</h2>
        <aside className="desktop-filters" aria-label="Filtros">
          {filters}
        </aside>
        <div className="catalog-content">
          <div className="catalog-toolbar">
            <div
              className="catalog-tabs"
              role="tablist"
              aria-label="Catálogo"
              onKeyDown={moveSelection}
            >
              {(
                [
                  ['all', 'Todos os NFTs'],
                  ['new', 'Novos lançamentos'],
                  ['trending', 'Em alta'],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  role="tab"
                  aria-selected={tab === search.tab}
                  tabIndex={tab === search.tab ? 0 : -1}
                  onClick={() => update({ tab })}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="sort-control">
              <label htmlFor="sort">Ordenar por:</label>
              <Select
                value={search.sort}
                onValueChange={(sort) => update({ sort: sort as CatalogSearch['sort'] })}
              >
                <SelectTrigger id="sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Listados recentemente</SelectItem>
                  <SelectItem value="price-asc">Menor preço</SelectItem>
                  <SelectItem value="price-desc">Maior preço</SelectItem>
                  <SelectItem value="popular">Popularidade</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {catalog.isPending ? (
            <Loading cards={9} />
          ) : catalog.isError ? (
            <Failure
              error={catalog.error}
              retry={() => {
                void catalog.refetch()
              }}
            />
          ) : (
            <>
              <p
                className={catalog.isFetching ? 'catalog-status fetching' : 'catalog-status'}
                role="status"
              >
                {catalog.data.total} NFTs encontrados{catalog.isFetching ? ' · Atualizando…' : ''}
              </p>
              {!catalog.data.items.length && (
                <div className="empty-state">
                  <h3>Nenhum NFT encontrado.</h3>
                  <p>Tente outra busca ou limpe os filtros.</p>
                </div>
              )}
              <div className="nft-grid">
                {catalog.data.items.map((nft, index) => (
                  <NftCard key={nft.id} nft={nft} favorite priority={index < 2} />
                ))}
              </div>
              <nav className="pagination" aria-label="Paginação">
                {search.page > 1 && (
                  <button
                    className="pagination-step"
                    aria-label="Página anterior"
                    onClick={() => update({ page: search.page - 1 })}
                  >
                    <ChevronLeft size={16} />
                  </button>
                )}
                {Array.from({ length: catalog.data.pages }, (_, i) => {
                  const last = catalog.data.pages - 1
                  const far = Math.abs(i + 1 - search.page) > 1 && i !== 0 && i !== last
                  // No celular as páginas distantes somem e uma reticência marca o salto.
                  const gap = far && (i === 1 || i === last - 1)
                  return (
                    <Fragment key={i}>
                      {gap && (
                        <span className="page-gap" aria-hidden="true">
                          …
                        </span>
                      )}
                      <button
                        className={far ? 'page-far' : undefined}
                        aria-label={'Página ' + (i + 1)}
                        aria-current={search.page === i + 1 ? 'page' : undefined}
                        onClick={() => update({ page: i + 1 })}
                      >
                        {i + 1}
                      </button>
                    </Fragment>
                  )
                })}
                {search.page < catalog.data.pages && (
                  <button
                    className="pagination-step"
                    aria-label="Próxima página"
                    onClick={() => update({ page: search.page + 1 })}
                  >
                    <ChevronRight size={16} />
                  </button>
                )}
              </nav>
            </>
          )}
        </div>
      </section>
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            filterTrigger.current?.focus()
          }}
        >
          <SheetTitle>Filtrar NFTs</SheetTitle>
          <SheetDescription>Combine coleções, preço e rede.</SheetDescription>
          <div className="drawer-filters">{filters}</div>
          <Button className="mt-4 w-full" onClick={() => setDrawer(false)}>
            Ver resultados
          </Button>
        </SheetContent>
      </Sheet>
      <div className="home-editorial">
        <section className="promo-grid">
          {[0, 2].map((index, i) => {
            const nft = featured.data?.items[index]
            return (
              nft && (
                <div className="promo" key={nft.id}>
                  <NftImage asset={nft.images[0].src} alt={nft.name + ' — ' + nft.collection} />
                  <div>
                    <h3>
                      {i === 0
                        ? 'Lançamentos gênesis de edição limitada'
                        : 'Arte digital selecionada e muito mais'}
                    </h3>
                    <p>
                      {i === 0
                        ? 'Colecione edições escassas diretamente dos criadores antes da revelação pública.'
                        : 'Explore novos artistas, coleções verificadas e obras digitais que definem a cultura.'}
                    </p>
                    <Button asChild>
                      <a href="#catalogo">
                        Explorar <ArrowRight size={16} />
                      </a>
                    </Button>
                  </div>
                </div>
              )
            )
          })}
        </section>
        <section className="journal">
          <h2>Diário da Cunhagem</h2>
          <p>
            Histórias, guias e insights para colecionadores sobre o universo da propriedade digital.
          </p>
          <div>
            {[
              'Como funciona a propriedade de NFTs',
              '10 artistas digitais para acompanhar',
              'Raridade, atributos e procedência',
              'Como proteger sua carteira',
            ].map((title, i) => {
              const nft = featured.data?.items[[2, 0, 1, 6][i]]
              return (
                <article key={title}>
                  {nft && (
                    <NftImage asset={nft.images[0].src} alt={nft.name + ' — ' + nft.collection} />
                  )}
                  <div>
                    <small>
                      {12 + i} de setembro | Leitura de {i + 2} min
                    </small>
                    <h3>{title}</h3>
                    <p>
                      {
                        [
                          'Aprenda a colecionar, negociar e verificar ativos digitais.',
                          'Conheça criadores que moldam a cultura digital.',
                          'Entenda raridade, procedência, direitos autorais e utilidade.',
                          'Proteja sua carteira, seus ativos e sua identidade.',
                        ][i]
                      }
                    </p>
                    <button onClick={editorialNotice}>Ler mais →</button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </div>
    </>
  )
}
