import { Link, useNavigate } from '@tanstack/react-router'
import { type FormEvent } from 'react'
import { collections, type CatalogSearch } from '@/contracts'
import { useCatalog } from '../hooks'
import { imageUrl } from '@/assets/images'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Failure, Loading } from '@/components/layout/feedback'
import { eth } from '@/lib/money'

export function HomePage({ search }: { search: CatalogSearch }) {
  const catalog = useCatalog(search)
  const navigate = useNavigate()
  const update = (patch: Partial<CatalogSearch>) => {
    void navigate({ to: '/', search: { ...search, ...patch, page: patch.page ?? 1 } })
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    update({ q: String(new FormData(event.currentTarget).get('q') ?? '') })
  }
  return (
    <>
      <section className="mb-16 grid items-center gap-8 py-8 md:grid-cols-2">
        <div>
          <h1 className="max-w-xl uppercase">Seja dono do futuro da arte digital</h1>
          <p className="mb-6 text-text-secondary">
            Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte
            digital, apoie artistas e tenha uma parte da cultura da internet.
          </p>
          <Button asChild>
            <a href="#catalogo">Explorar</a>
          </Button>
        </div>
        <img
          src={imageUrl('nft-1', 800)}
          alt="Emerald Ape com óculos e jaqueta verde"
          width={450}
          height={450}
          className="w-full max-w-[450px] justify-self-end rounded-xl"
          fetchPriority="high"
        />
      </section>
      <section id="catalogo">
        <h2>Explore o catálogo</h2>
        <form onSubmit={submit} className="mb-8 flex gap-3">
          <Input
            aria-label="Buscar NFTs"
            name="q"
            key={search.q}
            defaultValue={search.q}
            placeholder="Nome, coleção ou criador"
          />
          <Button type="submit">Buscar</Button>
        </form>
        <div className="grid items-start gap-8 md:grid-cols-[230px_1fr]">
          <aside aria-label="Filtros" className="panel stack">
            <fieldset>
              <legend className="mb-3 text-lg font-bold">Coleções</legend>
              <div className="stack gap-2">
                {collections.map((collection, index) => (
                  <div key={collection} className="flex items-center gap-2">
                    <Checkbox
                      id={`collection-${index}`}
                      checked={search.collections.includes(collection)}
                      onCheckedChange={(checked) =>
                        update({
                          collections: checked
                            ? [...search.collections, collection]
                            : search.collections.filter((value) => value !== collection),
                        })
                      }
                    />
                    <Label htmlFor={`collection-${index}`} className="text-xs">
                      {collection}
                    </Label>
                  </div>
                ))}
              </div>
            </fieldset>
            <form
              key={`${search.minPrice}:${search.maxPrice}`}
              onSubmit={(event) => {
                event.preventDefault()
                const data = new FormData(event.currentTarget)
                update({
                  minPrice: String(data.get('minPrice')) || undefined,
                  maxPrice: String(data.get('maxPrice')) || undefined,
                })
              }}
              className="stack gap-2"
            >
              <h3 className="font-bold">Faixa de preço em ETH</h3>
              <Label htmlFor="min-price">Mínimo</Label>
              <Input
                id="min-price"
                name="minPrice"
                inputMode="decimal"
                defaultValue={search.minPrice}
                placeholder="0.02"
                pattern="[0-9]+([.][0-9]{1,18})?"
              />
              <Label htmlFor="max-price">Máximo</Label>
              <Input
                id="max-price"
                name="maxPrice"
                inputMode="decimal"
                defaultValue={search.maxPrice}
                placeholder="12.30"
                pattern="[0-9]+([.][0-9]{1,18})?"
              />
              <Button type="submit" size="sm">
                Aplicar
              </Button>
            </form>
            <fieldset>
              <legend className="mb-3 text-lg font-bold">Rede</legend>
              <div className="stack gap-2">
                {(['Ethereum', 'Polygon', 'Solana'] as const).map((network) => (
                  <div className="flex items-center gap-2" key={network}>
                    <Checkbox
                      id={`network-${network}`}
                      checked={search.networks.includes(network)}
                      onCheckedChange={(checked) =>
                        update({
                          networks: checked
                            ? [...search.networks, network]
                            : search.networks.filter((value) => value !== network),
                        })
                      }
                    />
                    <Label htmlFor={`network-${network}`}>{network}</Label>
                  </div>
                ))}
              </div>
            </fieldset>
            <Button
              variant="outline"
              onClick={() =>
                update({
                  q: '',
                  collections: [],
                  networks: [],
                  minPrice: undefined,
                  maxPrice: undefined,
                  tab: 'all',
                  sort: 'recent',
                })
              }
            >
              Limpar filtros
            </Button>
          </aside>
          <div className="min-w-0">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <Tabs
                value={search.tab}
                onValueChange={(tab) => update({ tab: tab as CatalogSearch['tab'] })}
              >
                <TabsList aria-label="Catálogo">
                  <TabsTrigger value="all">Todos os NFTs</TabsTrigger>
                  <TabsTrigger value="new">Novos</TabsTrigger>
                  <TabsTrigger value="trending">Em alta</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="field">
                <Label htmlFor="sort">Ordenar por</Label>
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
                <p className="mb-4 text-text-secondary" role="status">
                  {catalog.data.total} NFTs encontrados{catalog.isFetching ? ' · Atualizando…' : ''}
                </p>
                {!catalog.data.items.length && <p>Nenhum NFT encontrado.</p>}
                <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                  {catalog.data.items.map((nft) => (
                    <article key={nft.id}>
                      <Link to="/nft/$nftId" params={{ nftId: nft.id }} className="group block">
                        <div className="mb-3 rounded-lg bg-card p-1.5">
                          <picture>
                            <source
                              type="image/avif"
                              srcSet={`${imageUrl(nft.images[0].src, 400, 'avif')} 400w, ${imageUrl(nft.images[0].src, 800, 'avif')} 800w`}
                              sizes="(min-width:1024px) 258px, 45vw"
                            />
                            <img
                              src={imageUrl(nft.images[0].src)}
                              alt={nft.images[0].alt}
                              width={400}
                              height={400}
                              loading="lazy"
                              className="aspect-square w-full rounded-lg object-cover"
                            />
                          </picture>
                        </div>
                        <h3 className="text-sm group-hover:text-text-accent">{nft.name}</h3>
                        <p className="font-bold text-text-accent">
                          {eth(nft.editions[0].priceEth)} ETH{' '}
                          {nft.editions[0].previousPriceEth && (
                            <del className="text-xs font-normal text-secondary">
                              {eth(nft.editions[0].previousPriceEth)} ETH
                            </del>
                          )}
                        </p>
                      </Link>
                    </article>
                  ))}
                </div>
                <nav aria-label="Paginação" className="mt-10 flex flex-wrap justify-end gap-2">
                  {Array.from({ length: catalog.data.pages }, (_, index) => (
                    <Button
                      key={index}
                      variant={search.page === index + 1 ? 'default' : 'outline'}
                      aria-current={search.page === index + 1 ? 'page' : undefined}
                      aria-label={`Página ${index + 1}`}
                      onClick={() => update({ page: index + 1 })}
                    >
                      {index + 1}
                    </Button>
                  ))}
                </nav>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
