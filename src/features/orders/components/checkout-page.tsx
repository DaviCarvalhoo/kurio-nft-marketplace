import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useAcceptQuote, useCart, useQuote } from '@/features/cart/hooks'
import { QuoteSummary } from '@/features/cart/components/cart-page'
import { useWallets } from '@/features/wallets/hooks'
import { useSession } from '@/features/auth/hooks'
import { useCreateOrder } from '../hooks'
import { readAttempt } from '@/lib/order-attempt'
import type { CreateOrderInput } from '@/contracts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Failure, Loading } from '@/components/layout/feedback'

export function CheckoutPage() {
  const cart = useCart()
  const quote = useQuote(cart.data)
  const wallets = useWallets()
  const { data: session } = useSession()
  const create = useCreateOrder()
  const accept = useAcceptQuote()
  const navigate = useNavigate()
  const [walletId, setWalletId] = useState('')
  const [connected, setConnected] = useState(false)
  const [refused, setRefused] = useState(false)
  const [review, setReview] = useState<CreateOrderInput | null>(null)
  const selectedWallet = wallets.data?.find((wallet) => wallet.id === walletId) ?? wallets.data?.[0]
  const attempt = readAttempt(session?.user.id ?? '')
  const send = (body: CreateOrderInput) =>
    create.mutate(body, {
      onSuccess: (order) => {
        void navigate({ to: '/pedido/$orderId', params: { orderId: order.id } })
      },
    })
  useEffect(() => {
    setReview(null)
  }, [quote.data?.quoteId])
  if (cart.isPending || quote.isPending || wallets.isPending) return <Loading cards={2} />
  return (
    <>
      <h1>Pagamento</h1>
      <p className="mb-8 text-text-secondary">
        Compra simulada. Nenhuma carteira real será conectada.
      </p>
      {attempt && (
        <div className="panel stack mb-8" role="status">
          <p>
            Existe uma tentativa em andamento. Recupere o mesmo pedido antes de iniciar outra
            compra.
          </p>
          <Button disabled={create.isPending} onClick={() => send(attempt!.body)}>
            Recuperar pedido
          </Button>
        </div>
      )}
      {create.isError && <Failure error={create.error} />}
      {cart.isError || quote.isError || wallets.isError ? (
        <Failure
          error={cart.error ?? quote.error ?? wallets.error}
          retry={() => {
            void cart.refetch()
            void quote.refetch()
            void wallets.refetch()
          }}
        />
      ) : !cart.data?.items.length ? (
        <>
          <p>Seu carrinho está vazio.</p>
          <Link to="/" className="text-text-accent">
            Explorar NFTs
          </Link>
        </>
      ) : (
        quote.data && (
          <div className="grid items-start gap-10 lg:grid-cols-[1fr_360px]">
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                if (
                  !connected ||
                  !selectedWallet ||
                  !quote.data ||
                  quote.data.issues.length ||
                  quote.isFetching ||
                  attempt
                )
                  return
                const data = new FormData(event.currentTarget)
                setReview({
                  quoteId: quote.data.quoteId,
                  walletId: selectedWallet.id,
                  network: selectedWallet.network,
                  collector: { name: String(data.get('name')), email: String(data.get('email')) },
                })
              }}
            >
              <div className="field">
                <Label htmlFor="collector-name">Nome do colecionador</Label>
                <Input
                  id="collector-name"
                  name="name"
                  defaultValue={session?.user.name}
                  minLength={2}
                  required
                />
              </div>
              <div className="field">
                <Label htmlFor="collector-email">E-mail do colecionador</Label>
                <Input
                  id="collector-email"
                  name="email"
                  type="email"
                  defaultValue={session?.user.email}
                  required
                />
              </div>
              <div className="field">
                <Label htmlFor="wallet">Carteira</Label>
                <Select
                  value={selectedWallet?.id ?? ''}
                  onValueChange={(value) => {
                    setWalletId(value)
                    setConnected(false)
                    setReview(null)
                  }}
                >
                  <SelectTrigger id="wallet">
                    <SelectValue placeholder="Selecione uma carteira" />
                  </SelectTrigger>
                  <SelectContent>
                    {wallets.data?.map((wallet) => (
                      <SelectItem value={wallet.id} key={wallet.id}>
                        {wallet.label} · {wallet.network}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedWallet ? (
                <>
                  <p className="break-all text-xs text-text-secondary">{selectedWallet.address}</p>
                  <div className="field">
                    <Label htmlFor="network">Rede</Label>
                    <Select value={selectedWallet.network}>
                      <SelectTrigger id="network">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={selectedWallet.network}>
                          {selectedWallet.network}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setConnected(!connected)
                        setRefused(false)
                        setReview(null)
                      }}
                    >
                      {connected ? 'Desconectar carteira' : 'Conectar carteira'}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setConnected(false)
                        setRefused(true)
                      }}
                    >
                      Simular recusa
                    </Button>
                  </div>
                  <p role="status">
                    {refused
                      ? 'Conexão recusada. Tente conectar novamente.'
                      : connected
                        ? 'Carteira conectada na simulação.'
                        : 'Conecte a carteira para continuar.'}
                  </p>
                </>
              ) : (
                <Link to="/carteiras" className="text-text-accent">
                  Cadastre uma carteira para continuar.
                </Link>
              )}
              <Button
                type="submit"
                disabled={
                  !connected ||
                  create.isPending ||
                  quote.isFetching ||
                  quote.data.issues.length > 0 ||
                  Boolean(attempt)
                }
              >
                Revisar compra
              </Button>
            </form>
            <aside className="panel stack">
              <h2>Resumo da compra</h2>
              {quote.data.items.map((item) => (
                <p key={`${item.nftId}:${item.editionId}`}>
                  {item.quantity} × {item.name} · {item.editionLabel}
                </p>
              ))}
              <QuoteSummary quote={quote.data} />
              {quote.data.issues.map((issue) => (
                <p key={`${issue.nftId}:${issue.code}`} role="alert">
                  {issue.message}
                </p>
              ))}
              {quote.data.issues.some((issue) => issue.code === 'price_changed') && (
                <Button disabled={accept.isPending} onClick={() => accept.mutate()}>
                  Aceitar novos valores
                </Button>
              )}
              <Link to="/carrinho" className="text-text-accent">
                Editar carrinho
              </Link>
              {accept.isError && <Failure error={accept.error} />}
            </aside>
          </div>
        )
      )}
      <Dialog
        open={Boolean(review)}
        onOpenChange={(open) => {
          if (!open) setReview(null)
        }}
      >
        <DialogContent>
          <DialogTitle className="mb-4 text-2xl font-bold">Revise sua compra</DialogTitle>
          <DialogDescription className="mb-6 text-text-secondary">
            Confirme os itens e os valores. O pedido será revalidado pela API.
          </DialogDescription>
          {quote.data && <QuoteSummary quote={quote.data} />}
          <p className="my-6">Rede: {review?.network}</p>
          <Button
            className="w-full"
            disabled={
              create.isPending ||
              !review ||
              quote.isFetching ||
              review.quoteId !== quote.data?.quoteId
            }
            onClick={() => {
              if (review) send(review)
            }}
          >
            {create.isPending ? 'Enviando pedido…' : 'Confirmar compra'}
          </Button>
          {create.isError && <Failure error={create.error} />}
        </DialogContent>
      </Dialog>
    </>
  )
}
