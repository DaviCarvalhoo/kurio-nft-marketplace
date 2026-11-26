import { Link } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import type { Quote } from '@/contracts'
import { useCart, useCartMutation, useQuote } from '../hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Failure, Loading } from '@/components/layout/feedback'
import { imageUrl } from '@/assets/images'
import { http } from '@/lib/http'
import { queryClient } from '@/lib/query-client'
import { eth } from '@/lib/money'

export function QuoteSummary({ quote }: { quote: Quote }) {
  return (
    <dl className="stack gap-3 text-sm tabular-nums">
      {[
        ['Subtotal', quote.subtotal],
        ['Desconto', quote.discount],
        ['Taxa de rede', quote.networkFee],
        ['Total', quote.total],
      ].map(([label, value]) => (
        <div key={label} className="flex flex-wrap justify-between gap-4">
          <dt>{label}</dt>
          <dd className={label === 'Total' ? 'font-bold text-text-accent' : ''}>
            {eth(value)} ETH
          </dd>
        </div>
      ))}
    </dl>
  )
}
export function useAcceptQuote() {
  return useMutation({
    mutationFn: async () => {
      await http.post('/quotes', { acceptChanges: true })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        predicate: ({ queryKey }) => ['cart', 'quote'].includes(String(queryKey[2])),
      })
    },
  })
}
export function CartPage() {
  const cart = useCart()
  const quote = useQuote(cart.data)
  const mutation = useCartMutation()
  const accept = useAcceptQuote()
  if (cart.isPending) return <Loading />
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
      <h1>Seu carrinho</h1>
      {!cart.data.items.length ? (
        <div className="stack">
          <p>Seu carrinho está vazio.</p>
          <Button asChild>
            <Link to="/">Explorar NFTs</Link>
          </Button>
        </div>
      ) : (
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_340px]">
          <div className="stack">
            {quote.isPending ? (
              <Loading />
            ) : quote.isError ? (
              <Failure
                error={quote.error}
                retry={() => {
                  void quote.refetch()
                }}
              />
            ) : (
              quote.data.items.map((item) => (
                <article
                  key={`${item.nftId}:${item.editionId}`}
                  className="flex flex-wrap items-center gap-5 border-b pb-6"
                >
                  <img
                    src={imageUrl(item.image)}
                    alt={item.name}
                    width={100}
                    height={100}
                    className="size-24 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      to="/nft/$nftId"
                      params={{ nftId: item.nftId }}
                      className="text-text-accent"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-text-secondary">
                      {item.editionLabel} · {eth(item.unitPriceEth)} ETH
                    </p>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault()
                        const data = new FormData(event.currentTarget)
                        mutation.mutate({
                          type: 'update',
                          item: {
                            nftId: item.nftId,
                            editionId: item.editionId,
                            quantity: Number(data.get('quantity')),
                          },
                        })
                      }}
                      className="mt-3 flex flex-wrap items-end gap-2"
                    >
                      <div className="field">
                        <Label htmlFor={`qty-${item.nftId}-${item.editionId}`}>Quantidade</Label>
                        <Input
                          className="w-24"
                          id={`qty-${item.nftId}-${item.editionId}`}
                          name="quantity"
                          type="number"
                          min={1}
                          max={100}
                          required
                          defaultValue={item.quantity}
                          key={item.quantity}
                        />
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        type="submit"
                        disabled={mutation.isPending}
                      >
                        Atualizar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={mutation.isPending}
                        onClick={() =>
                          mutation.mutate({
                            type: 'remove',
                            nftId: item.nftId,
                            editionId: item.editionId,
                          })
                        }
                      >
                        Remover
                      </Button>
                    </form>
                  </div>
                </article>
              ))
            )}
            {mutation.isError && <Failure error={mutation.error} />}
            <form
              onSubmit={(event) => {
                event.preventDefault()
                mutation.mutate({
                  type: 'coupon',
                  code: String(new FormData(event.currentTarget).get('coupon')),
                })
              }}
              className="flex flex-wrap items-end gap-3"
            >
              <div className="field grow">
                <Label htmlFor="coupon">Cupom</Label>
                <Input
                  id="coupon"
                  name="coupon"
                  required
                  maxLength={40}
                  defaultValue={cart.data.coupon ?? ''}
                />
              </div>
              <Button type="submit" disabled={mutation.isPending}>
                Aplicar cupom
              </Button>
              {cart.data.coupon && (
                <Button
                  variant="outline"
                  onClick={() => mutation.mutate({ type: 'coupon', code: null })}
                >
                  Remover cupom
                </Button>
              )}
            </form>
          </div>
          <aside className="panel stack">
            <h2>Resumo</h2>
            {quote.isPending ? (
              <Loading />
            ) : quote.isError ? (
              <Failure error={quote.error} />
            ) : (
              <>
                <QuoteSummary quote={quote.data} />
                {quote.data.issues.map((issue) => (
                  <p
                    role="status"
                    key={`${issue.nftId}:${issue.code}`}
                    className="text-text-secondary"
                  >
                    {issue.message}
                  </p>
                ))}
                {quote.data.issues.some((issue) => issue.code === 'price_changed') && (
                  <Button
                    variant="outline"
                    disabled={accept.isPending}
                    onClick={() => accept.mutate()}
                  >
                    Aceitar novos valores
                  </Button>
                )}
                <Button asChild disabled={quote.data.issues.length > 0}>
                  <Link
                    to="/checkout"
                    aria-disabled={quote.data.issues.length > 0}
                    onClick={(event) => {
                      if (quote.data.issues.length) event.preventDefault()
                    }}
                  >
                    Ir para pagamento
                  </Link>
                </Button>
              </>
            )}
            {accept.isError && <Failure error={accept.error} />}
          </aside>
        </div>
      )}
    </>
  )
}
