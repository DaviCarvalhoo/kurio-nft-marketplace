import { Link } from '@tanstack/react-router'
import { lazy, Suspense, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Quote, Cart } from '@/contracts'
import { useAcceptQuote, useCart, useCartMutation, useQuote } from '../hooks'
import { useNft } from '@/features/catalog/hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Failure, Loading } from '@/components/layout/feedback'
import { Breadcrumb, MobileTitle, NftImage, Stepper } from '@/components/layout/market'
import { eth } from '@/lib/money'
import { errorMessage } from '@/lib/http'
const Related = lazy(() =>
  import('@/components/layout/related').then((module) => ({ default: module.Related })),
)

export function QuoteSummary({ quote, receipt = false }: { quote: Quote; receipt?: boolean }) {
  return (
    <dl className="quote-summary">
      {[
        ['Subtotal', quote.subtotal],
        ['Desconto do lançamento', quote.discount],
        ['Taxa de rede', quote.networkFee],
        ['Total', quote.total],
      ]
        .filter(
          ([label]) => !receipt || label !== 'Desconto do lançamento' || Number(quote.discount) > 0,
        )
        .map(([label, value]) => (
          <div key={label} className={label === 'Total' ? 'quote-total' : ''}>
            <dt>
              {label}
              {receipt &&
                label === 'Desconto do lançamento' &&
                quote.coupon &&
                ` (${quote.coupon})`}
            </dt>
            <dd>
              {label === 'Desconto do lançamento' && '(-) '}
              {eth(value)} ETH
            </dd>
            {label === 'Taxa de rede' && <small>Taxa estimada</small>}
          </div>
        ))}
    </dl>
  )
}
export function CouponForm({ cart }: { cart: Cart }) {
  const mutation = useCartMutation()
  const [code, setCode] = useState(cart.coupon ?? '')
  const [missing, setMissing] = useState(false)
  const invalid = missing || mutation.isError
  return (
    <form
      noValidate
      className="coupon-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (!code.trim()) return setMissing(true)
        mutation.mutate(
          { type: 'coupon', code: code.trim() },
          {
            onSuccess: () => toast.success('Cupom aplicado.'),
            onError: (error) => toast.error(errorMessage(error)),
          },
        )
      }}
    >
      <label htmlFor="coupon">Código promocional</label>
      <div>
        <Input
          id="coupon"
          name="coupon"
          placeholder="Digite o código promocional..."
          aria-invalid={invalid}
          aria-describedby={invalid ? 'coupon-error' : undefined}
          maxLength={40}
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setMissing(false)
          }}
        />
        <Button type="submit" disabled={mutation.isPending}>
          Aplicar
        </Button>
      </div>
      {invalid && (
        <p className="form-error" id="coupon-error" role="alert">
          {missing ? 'Digite um código promocional.' : errorMessage(mutation.error)}
        </p>
      )}
      {cart.coupon && (
        <button
          type="button"
          className="text-text-accent"
          onClick={() =>
            mutation.mutate(
              { type: 'coupon', code: null },
              {
                onSuccess: () => {
                  setCode('')
                  toast.success('Cupom removido.')
                },
              },
            )
          }
        >
          Remover cupom {cart.coupon}
        </button>
      )}
    </form>
  )
}
export function QuoteItems({ items }: { items: Quote['items'] }) {
  return (
    <div className="order-items">
      {items.map((item) => (
        <div className="order-item" key={item.nftId + item.editionId}>
          <NftImage asset={item.image} alt={item.name + ' — Kurio Editions'} />
          <div>
            <b>{item.name}</b>
            <p>ID do token: #{item.name.split('#')[1]?.padStart(4, '0')}</p>
          </div>
          <span>(× {item.quantity})</span>
          <strong>{eth(item.totalEth)} ETH</strong>
        </div>
      ))}
    </div>
  )
}
function CartRow({ item }: { item: Quote['items'][number] }) {
  const mutation = useCartMutation()
  const query = useNft(item.nftId)
  const edition = query.data?.editions.find((e) => e.id === item.editionId)
  return (
    <article className="cart-row">
      <div className="cart-product">
        <NftImage
          asset={item.image}
          alt={item.name + ' — ' + (query.data?.collection ?? 'Kurio Editions')}
        />
        <div>
          <Link to="/nft/$nftId" params={{ nftId: item.nftId }}>
            {item.name}
          </Link>
          <p className="desktop-copy">ID do token: #{item.name.split('#')[1]?.padStart(4, '0')}</p>
          <p className="mobile-copy">Edição: {item.editionLabel}</p>
        </div>
      </div>
      <p className="cart-unit">{eth(item.unitPriceEth)} ETH</p>
      <Stepper
        value={item.quantity}
        max={edition ? Math.min(edition.available, edition.maxPerOrder) : item.quantity}
        disabled={mutation.isPending}
        onChange={(quantity) =>
          mutation.mutate(
            { type: 'update', item: { nftId: item.nftId, editionId: item.editionId, quantity } },
            { onError: (error) => toast.error(errorMessage(error)) },
          )
        }
      />
      <strong className="cart-line-total">{eth(item.totalEth)} ETH</strong>
      <button
        className="remove-item"
        aria-label={'Remover ' + item.name}
        disabled={mutation.isPending}
        onClick={() =>
          mutation.mutate(
            { type: 'remove', nftId: item.nftId, editionId: item.editionId },
            {
              onSuccess: () => toast.success('NFT removido do carrinho.'),
              onError: (error) => toast.error(errorMessage(error)),
            },
          )
        }
      >
        <Trash2 size={20} />
      </button>
    </article>
  )
}
export function CartPage() {
  const cart = useCart()
  const quote = useQuote(cart.data)
  const accept = useAcceptQuote()
  if (cart.isPending) return <Loading cards={3} />
  if (cart.isError)
    return (
      <Failure
        error={cart.error}
        retry={() => {
          void cart.refetch()
        }}
      />
    )
  return (
    <>
      <Breadcrumb>Carrinho</Breadcrumb>
      <MobileTitle>Carrinho de NFTs</MobileTitle>
      {!cart.data.items.length ? (
        <div className="empty-state">
          <h1>Seu carrinho está vazio.</h1>
          <p>Encontre a próxima obra da sua coleção.</p>
          <Button asChild className="mt-6">
            <Link to="/">Explorar NFTs</Link>
          </Button>
        </div>
      ) : (
        <div className="cart-layout">
          <section aria-label="NFTs no carrinho">
            <div className="cart-table-head">
              <span>NFTs</span>
              <span>Preço</span>
              <span>Edições</span>
              <span>Total</span>
            </div>
            {quote.isPending ? (
              <Loading cards={3} />
            ) : quote.isError ? (
              <Failure
                error={quote.error}
                retry={() => {
                  void quote.refetch()
                }}
              />
            ) : (
              <div className="cart-rows">
                {quote.data.items.map((item) => (
                  <CartRow key={item.nftId + item.editionId} item={item} />
                ))}
              </div>
            )}
          </section>
          <aside className="cart-summary">
            <h2>Resumo da carteira</h2>
            <CouponForm cart={cart.data} />
            {quote.isPending ? (
              <div
                className="summary-skeleton shimmer"
                role="status"
                aria-label="Carregando resumo"
              />
            ) : quote.isError ? (
              <Failure
                error={quote.error}
                retry={() => {
                  void quote.refetch()
                }}
              />
            ) : (
              <>
                <QuoteSummary quote={quote.data} />
                <div aria-live="polite">
                  {quote.data.issues.map((issue) => (
                    <p key={issue.nftId + issue.code} className="form-error">
                      {issue.message}
                    </p>
                  ))}
                </div>
                {quote.data.issues.some((issue) => issue.code === 'price_changed') && (
                  <Button
                    variant="outline"
                    disabled={accept.isPending}
                    onClick={() => accept.mutate()}
                  >
                    Aceitar novos valores
                  </Button>
                )}
                <Button asChild className="checkout-link">
                  <Link
                    to="/checkout"
                    aria-disabled={quote.data.issues.length > 0}
                    onClick={(event) => {
                      if (quote.data.issues.length) event.preventDefault()
                    }}
                  >
                    Conectar e finalizar
                  </Link>
                </Button>
                <Link to="/" className="continue-link">
                  Continuar explorando
                </Link>
                {quote.isFetching && (
                  <p role="status" className="text-xs">
                    Atualizando cotação…
                  </p>
                )}
              </>
            )}
            {accept.isError && <Failure error={accept.error} />}
          </aside>
        </div>
      )}
      <Suspense fallback={<div className="h-96" />}>
        <Related title="Colecionadores também viram" />
      </Suspense>
    </>
  )
}
