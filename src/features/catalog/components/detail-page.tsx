import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Mail, Search, Star, Twitter, Linkedin, ShoppingCart } from 'lucide-react'
import { toast } from 'sonner'
import { isAxiosError } from 'axios'
import { useNft } from '../hooks'
import { useCartMutation } from '@/features/cart/hooks'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Failure, Loading } from '@/components/layout/feedback'
import { Breadcrumb, FavoriteButton, NftImage, Stepper } from '@/components/layout/market'
import { eth } from '@/lib/money'
import { errorMessage } from '@/lib/http'
import { moveSelection } from '@/lib/keyboard'
const Related = lazy(() =>
  import('@/components/layout/related').then((module) => ({ default: module.Related })),
)

export function DetailPage({ id }: { id: string }) {
  const query = useNft(id)
  const [editionId, setEditionId] = useState('standard')
  const [editionNotice, setEditionNotice] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [image, setImage] = useState(0)
  const [zoom, setZoom] = useState(false)
  const zoomTrigger = useRef<HTMLButtonElement>(null)
  const [tab, setTab] = useState('details')
  const cart = useCartMutation()
  const navigate = useNavigate()
  useEffect(() => {
    const editions = query.data?.editions
    const selected = editions?.find((item) => item.id === editionId) ?? editions?.[0]
    if (!selected || selected.available) return
    const alternative = editions?.find((item) => item.available > 0)
    if (alternative) {
      setEditionId(alternative.id)
      setQuantity(1)
      setEditionNotice(`A edição selecionada esgotou. Edição ${alternative.label} selecionada.`)
    } else {
      setEditionNotice('Todas as edições deste NFT estão esgotadas.')
    }
  }, [query.data, editionId])
  if (query.isPending)
    return (
      <div className="detail-loading">
        <Loading cards={2} />
      </div>
    )
  // Falha num refetch de fundo não derruba a página: os dados já carregados continuam na tela.
  if (query.isError && !query.data)
    return (
      <div className="empty-state">
        <h1>
          {isAxiosError(query.error) && query.error.response?.status === 404
            ? 'NFT não encontrado'
            : 'Não foi possível carregar este NFT'}
        </h1>
        <Failure
          error={query.error}
          retry={() => {
            void query.refetch()
          }}
        />
        <Link to="/">Voltar ao catálogo</Link>
      </div>
    )
  const nft = query.data
  const edition = nft.editions.find((value) => value.id === editionId) ?? nft.editions[0]
  const art = nft.images[image] ?? nft.images[0]
  const buy = () =>
    cart.mutate(
      { type: 'add', item: { nftId: nft.id, editionId: edition.id, quantity } },
      {
        onSuccess: () => {
          toast.success('NFT adicionado ao carrinho.')
          void navigate({ to: '/carrinho' })
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    )
  const share = encodeURIComponent(window.location.href)
  return (
    <>
      <Breadcrumb />
      <div className="detail-mobile-tools">
        <Link to="/" aria-label="Voltar ao catálogo">
          <ArrowLeft size={19} />
        </Link>
        <FavoriteButton nft={nft} compact />
      </div>
      <section className="detail-layout">
        <div className="detail-gallery">
          <div className="thumbnails">
            {Array.from({ length: 4 }, (_, i) => (
              <button
                key={i}
                aria-label={'Ver imagem ' + (i + 1)}
                aria-pressed={image === i}
                onClick={() => setImage(i)}
              >
                <NftImage
                  asset={(nft.images[i] ?? nft.images[0]).src}
                  alt={nft.name + ' — ' + nft.collection + ', vista ' + (i + 1)}
                />
              </button>
            ))}
          </div>
          <div className="detail-main-art">
            <NftImage asset={art.src} alt={nft.name + ' — ' + nft.collection} high />
            <button ref={zoomTrigger} aria-label="Ampliar imagem" onClick={() => setZoom(true)}>
              <Search size={26} />
            </button>
          </div>
        </div>
        <div className="detail-info">
          <h1>{nft.name}</h1>
          <div className="detail-price-rating">
            <p className="detail-price">
              {eth(edition.priceEth)} ETH{' '}
              {edition.previousPriceEth && <del>{eth(edition.previousPriceEth)} ETH</del>}
            </p>
            <div className="rating">
              <span className="desktop-stars" role="img" aria-label={nft.rating + ' de 5 estrelas'}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} size={15} fill="currentColor" />
                ))}
              </span>
              <span className="mobile-rating">
                <Star size={14} fill="currentColor" />
                {nft.rating}
                <span className="rating-count">({nft.reviewCount})</span>
              </span>
              <span className="desktop-copy">
                {nft.reviewCount}
                <span className="desktop-copy"> avaliações de colecionadores</span>
              </span>
            </div>
          </div>
          <h2 className="about-label">Sobre este NFT:</h2>
          <p className="detail-description">
            <span className="desktop-copy">{nft.description}</span>
            <span className="mobile-copy">{nft.shortDescription ?? nft.description}</span>
          </p>
          <fieldset className="edition-picker">
            <legend>Edição:</legend>
            <div role="radiogroup" aria-label="Edição" onKeyDown={moveSelection}>
              {nft.editions.map((item) => (
                <button
                  key={item.id}
                  role="radio"
                  aria-checked={item.id === edition.id}
                  tabIndex={item.id === edition.id ? 0 : -1}
                  disabled={!item.available}
                  onClick={() => {
                    setEditionId(item.id)
                    setQuantity(1)
                  }}
                >
                  {item.label}
                  {!item.available && ' · esgotada'}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="sr-only" role="status">
            {editionNotice}
          </p>
          <div className="detail-buy">
            <div className="buy-quantity">
              <span className="mobile-copy">Qtd.</span>
              <Stepper
                value={quantity}
                max={Math.min(edition.maxPerOrder, edition.available)}
                onChange={setQuantity}
              />
              <strong className="mobile-copy">{eth(edition.priceEth)} ETH</strong>
            </div>
            <div className="buy-buttons">
              <Button
                disabled={cart.isPending || !edition.available}
                onClick={buy}
                aria-label="COMPRAR"
              >
                <span className="desktop-copy">COMPRAR</span>
                <span className="mobile-copy">Comprar NFT</span>
              </Button>
              <div className="desktop-favorite">
                <FavoriteButton nft={nft} />
              </div>
              <Link className="mobile-cart-button" to="/carrinho" aria-label="Ver carrinho">
                <ShoppingCart size={22} />
              </Link>
            </div>
          </div>
          <dl className="nft-metadata">
            <div>
              <dt>ID do token:</dt>
              <dd>#{nft.tokenId ?? nft.id.replace('nft-', '').padStart(4, '0')}</dd>
            </div>
            <div>
              <dt>Coleção:</dt>
              <dd>{nft.collectionName ?? nft.collection}</dd>
            </div>
            <div>
              <dt>Atributos:</dt>
              <dd>{nft.attributes?.join(', ') ?? 'Arte digital'}</dd>
            </div>
          </dl>
          <div className="share-links">
            <b>Compartilhar este NFT:</b>
            <a
              href={'https://www.linkedin.com/sharing/share-offsite/?url=' + share}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Compartilhar no LinkedIn"
            >
              <Linkedin size={16} />
            </a>
            <a
              href={'mailto:?subject=' + encodeURIComponent(nft.name) + '&body=' + share}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Compartilhar por e-mail"
            >
              <Mail size={16} />
            </a>
            <a
              href={'https://twitter.com/intent/tweet?url=' + share}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Compartilhar no X"
            >
              <Twitter size={16} />
            </a>
          </div>
          {query.isFetching && (
            <p role="status" className="text-xs">
              Atualizando…
            </p>
          )}
        </div>
      </section>
      <section className="detail-tabs">
        <div role="tablist" aria-label="Informações do NFT" onKeyDown={moveSelection}>
          <button role="tab" aria-selected={tab === 'details'} onClick={() => setTab('details')}>
            Detalhes<span className="desktop-copy"> do NFT</span>
          </button>
          <button role="tab" aria-selected={tab === 'reviews'} onClick={() => setTab('reviews')}>
            Avaliações<span className="desktop-copy"> de colecionadores</span> ({nft.reviewCount})
          </button>
        </div>
        <div role="tabpanel">
          {tab === 'details' ? (
            <>
              <p>
                {nft.name} é uma obra digital {edition.label} finalizada à mão da coleção Kurio
                Editions. Cada atributo fica armazenado nos metadados do token e verificado na{' '}
                {nft.network}. A obra explora identidade, movimento e luz em um mundo digital sem
                fronteiras.
              </p>
              <p>
                A propriedade inclui a arte em alta resolução, lançamentos exclusivos para
                colecionadores e um registro permanente de procedência registrada na rede. O criador
                recebe 5% de direitos autorais nas vendas secundárias, apoiando novos trabalhos e
                lançamentos da comunidade.
              </p>
              <h3>Rede:</h3>
              <p>
                Cunhado na {nft.network} com procedência imutável e metadados armazenados no IPFS.
              </p>
              <h3>Contrato:</h3>
              <p>
                Direitos autorais do criador: 5% nas vendas secundárias, pagos automaticamente pelos
                mercados compatíveis.
              </p>
              <h3>Direitos autorais:</h3>
              <p>Contrato inteligente ERC-721 verificado. Dados e transações simulados.</p>
            </>
          ) : (
            <>
              <h3>Avaliações de colecionadores</h3>
              <p>
                Nota média: {nft.rating}/5 · {nft.reviewCount} avaliações.
              </p>
              <p>Comentários individuais não estão disponíveis nesta demonstração.</p>
            </>
          )}
        </div>
      </section>
      <Suspense fallback={<div className="h-96" />}>
        <Related
          title="Mais desta coleção"
          collection={nft.collectionName ?? nft.collection}
          exclude={nft.id}
        />
      </Suspense>
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent
          className="zoom-dialog"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            zoomTrigger.current?.focus()
          }}
        >
          <DialogTitle>{nft.name}</DialogTitle>
          <DialogDescription>Visualização ampliada da obra.</DialogDescription>
          <NftImage asset={art.src} alt={nft.name + ' — ' + nft.collection} high />
        </DialogContent>
      </Dialog>
    </>
  )
}
