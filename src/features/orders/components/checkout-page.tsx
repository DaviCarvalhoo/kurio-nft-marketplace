import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAcceptQuote, useCart, useQuote } from '@/features/cart/hooks'
import { CouponForm, QuoteItems, QuoteSummary } from '@/features/cart/components/cart-page'
import { useWallets } from '@/features/wallets/hooks'
import { useSession } from '@/features/auth/hooks'
import { useCreateOrder } from '../hooks'
import { readAttempt } from '@/lib/order-attempt'
import type { CreateOrderInput, Quote } from '@/contracts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Failure, Loading } from '@/components/layout/feedback'
import { Breadcrumb, EnsInput, MobileTitle } from '@/components/layout/market'
import { eth } from '@/lib/money'

const collectorSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome de exibição.'),
  email: z.email('Informe um e-mail válido.'),
  username: z.string().trim().min(2, 'Informe seu nome de usuário.'),
  profileName: z.string().max(100),
  referral: z.string().max(100),
  ens: z
    .string()
    .max(100)
    .refine((value) => !value || /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.eth$/i.test(value), {
      message: 'Use letras, números ou hífen no nome ENS.',
    }),
  note: z.string().max(500, 'Use até 500 caracteres.'),
})
type Collector = z.infer<typeof collectorSchema>
export function CheckoutPage() {
  const cart = useCart()
  const quote = useQuote(cart.data)
  const wallets = useWallets()
  const { data: session } = useSession()
  const create = useCreateOrder()
  const accept = useAcceptQuote()
  const navigate = useNavigate()
  const [walletId, setWalletId] = useState('')
  const [showCollector, setShowCollector] = useState(false)
  const [connection, setConnection] = useState<
    'disconnected' | 'connecting' | 'connected' | 'refused'
  >('disconnected')
  const [review, setReview] = useState<CreateOrderInput | null>(null)
  const [previousQuote, setPreviousQuote] = useState<Quote | null>(null)
  const reviewTrigger = useRef<HTMLButtonElement>(null)
  const acceptTrigger = useRef<HTMLButtonElement>(null)
  const quoteFeedback = useRef<HTMLDivElement>(null)
  const selectedWallet = wallets.data?.find((wallet) => wallet.id === walletId) ?? wallets.data?.[0]
  const attempt = readAttempt(session?.user.id ?? '')
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Collector>({
    resolver: zodResolver(collectorSchema),
    values: {
      name: session?.user.name ?? '',
      email: session?.user.email ?? '',
      username: session?.user.username ?? session?.user.name ?? '',
      profileName: selectedWallet?.profileName ?? '',
      referral: selectedWallet?.referral ?? '',
      ens: session?.user.ens ?? '',
      note: '',
    },
    resetOptions: { keepDirtyValues: true },
  })
  const send = (body: CreateOrderInput) =>
    create.mutate(body, {
      onSuccess: (order) => {
        void navigate({ to: '/pedido/$orderId', params: { orderId: order.id } })
      },
    })
  useEffect(() => {
    setReview(null)
  }, [quote.data?.cartVersion, quote.data?.total, quote.data?.coupon, quote.data?.issues.length])
  useEffect(() => {
    if (connection !== 'connecting') return
    const timer = window.setTimeout(() => setConnection('connected'), 450)
    return () => window.clearTimeout(timer)
  }, [connection])
  const selectWallet = (id: string) => {
    setWalletId(id)
    setConnection('disconnected')
    setReview(null)
  }
  const requestReview = handleSubmit(
    (data) => {
      if (!selectedWallet || !quote.data || quote.data.issues.length || quote.isFetching || attempt)
        return
      setReview({
        quoteId: quote.data.quoteId,
        walletId: selectedWallet.id,
        network: selectedWallet.network,
        collector: data,
      })
    },
    () => setShowCollector(true),
  )
  const confirm = async () => {
    if (!review || !quote.data || connection !== 'connected') return
    const original = quote.data
    const fresh = await quote.refetch()
    if (!fresh.data || fresh.isError) {
      setReview(null)
      return
    }
    const changed =
      JSON.stringify([
        original.items,
        original.subtotal,
        original.discount,
        original.networkFee,
        original.total,
        original.coupon,
      ]) !==
      JSON.stringify([
        fresh.data.items,
        fresh.data.subtotal,
        fresh.data.discount,
        fresh.data.networkFee,
        fresh.data.total,
        fresh.data.coupon,
      ])
    if (changed || fresh.data.issues.length) {
      setPreviousQuote(original)
      setReview(null)
      return
    }
    send({ ...review, quoteId: fresh.data.quoteId })
  }
  const field = (key: keyof Collector, label: string, required = false) => (
    <div className="field">
      <label htmlFor={'collector-' + key}>
        {label}
        {required && <span className="required-mark">*</span>}
      </label>
      <Input
        id={'collector-' + key}
        type={key === 'email' ? 'email' : 'text'}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? key + '-error' : undefined}
        {...register(key)}
      />
      {errors[key] && (
        <p id={key + '-error'} className="form-error">
          {errors[key]?.message}
        </p>
      )}
    </div>
  )
  if (
    !cart.isError &&
    !quote.isError &&
    !wallets.isError &&
    (cart.isPending || (cart.data && quote.isPending) || wallets.isPending)
  )
    return (
      <div className="checkout-loading">
        <Loading cards={2} />
      </div>
    )
  return (
    <>
      <Breadcrumb>Pagamento</Breadcrumb>
      <MobileTitle>Pagamento com carteira</MobileTitle>
      <h1 className="sr-only">Pagamento</h1>
      {attempt && (
        <div className="panel stack mb-8" role="status">
          <p>
            Existe uma tentativa em andamento. Recupere o mesmo pedido antes de iniciar outra
            compra.
          </p>
          <Button disabled={create.isPending} onClick={() => send(attempt.body)}>
            Recuperar pedido
          </Button>
        </div>
      )}
      {create.isError && !review && <Failure error={create.error} />}
      {cart.isError || quote.isError || wallets.isError ? (
        <Failure
          error={cart.error ?? quote.error ?? wallets.error}
          retry={() => {
            void wallets.refetch()
            void cart.refetch().then((result) => {
              if (!result.isError && cart.data) void quote.refetch()
            })
          }}
        />
      ) : !cart.data?.items.length ? (
        <div className="empty-state">
          <p>Seu carrinho está vazio.</p>
          <Link to="/">Explorar NFTs</Link>
        </div>
      ) : (
        quote.data && (
          <div className="checkout-layout">
            <form
              id="collector-form"
              className={showCollector ? 'collector-form show-collector' : 'collector-form'}
              noValidate
              onSubmit={requestReview}
            >
              <h2>Perfil do colecionador</h2>
              <div className="form-columns">
                {field('name', 'Nome de exibição', true)}
                {field('username', 'Nome de usuário', true)}
                <div className="field">
                  <label htmlFor="checkout-network">
                    Rede <span className="required-mark">*</span>
                  </label>
                  <select
                    id="checkout-network"
                    value={selectedWallet?.network ?? ''}
                    onChange={(e) => {
                      const wallet = wallets.data?.find((w) => w.network === e.target.value)
                      if (wallet) selectWallet(wallet.id)
                    }}
                    disabled={!selectedWallet}
                  >
                    {!selectedWallet && <option value="">Selecione uma rede</option>}
                    {[...new Set(wallets.data?.map((w) => w.network))].map((network) => (
                      <option key={network}>{network}</option>
                    ))}
                  </select>
                </div>
                {field('profileName', 'Nome do perfil')}
                <div className="field">
                  <label htmlFor="checkout-address">
                    Endereço da carteira<span className="required-mark">*</span>
                  </label>
                  <Input id="checkout-address" value={selectedWallet?.address ?? ''} readOnly />
                </div>
                <div className="field secondary-address">
                  <label htmlFor="checkout-secondary" className="sr-only">
                    ENS ou carteira secundária
                  </label>
                  <Input
                    id="checkout-secondary"
                    value={selectedWallet?.secondaryAddress ?? ''}
                    placeholder="ENS ou carteira secundária (opcional)"
                    readOnly
                  />
                </div>
                <div className="field">
                  <label htmlFor="checkout-provider">
                    Tipo de carteira<span className="required-mark">*</span>
                  </label>
                  <select
                    id="checkout-provider"
                    value={selectedWallet?.id ?? ''}
                    disabled={!selectedWallet}
                    onChange={(e) => selectWallet(e.target.value)}
                  >
                    {!selectedWallet && <option value="">Selecione uma carteira</option>}
                    {wallets.data
                      ?.filter((w) => w.network === selectedWallet?.network)
                      .map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.provider}
                        </option>
                      ))}
                  </select>
                </div>
                {field('referral', 'Código de indicação')}
                {field('email', 'E-mail', true)}
                <div className="field">
                  <label htmlFor="collector-ens">Nome ENS</label>
                  <Controller
                    control={control}
                    name="ens"
                    render={({ field: ens }) => (
                      <EnsInput
                        id="collector-ens"
                        name={ens.name}
                        ref={ens.ref}
                        value={ens.value}
                        onChange={ens.onChange}
                        onBlur={ens.onBlur}
                        aria-invalid={!!errors.ens}
                        aria-describedby={errors.ens ? 'ens-error' : undefined}
                      />
                    )}
                  />
                  {errors.ens && (
                    <p id="ens-error" className="form-error">
                      {errors.ens.message}
                    </p>
                  )}
                </div>
              </div>
              <Link className="other-wallet" to="/carteiras">
                ◯ Usar outra carteira?
              </Link>
              <div className="field collector-note">
                <label htmlFor="collector-note">Observação do colecionador (opcional)</label>
                <Textarea id="collector-note" {...register('note')} maxLength={500} />
              </div>
            </form>
            <aside className="checkout-summary">
              <h2>Seus NFTs</h2>
              <div className="checkout-table-head">
                <span>NFTs</span>
                <span>Subtotal</span>
              </div>
              <QuoteItems items={quote.data.items} />
              <details className="checkout-coupon">
                <summary>Tem um código promocional? Aplique aqui</summary>
                <CouponForm cart={cart.data} />
              </details>
              <QuoteSummary quote={quote.data} />
              <div className="checkout-wallets">
                {!selectedWallet && (
                  <p className="provider-hint" role="status">
                    Cadastre uma carteira para continuar a compra.{' '}
                    <Link to="/carteiras" search={{ redirect: '/checkout' }}>
                      Cadastrar carteira
                    </Link>
                  </p>
                )}
                <div className="wallets-heading">
                  <h2>Carteira conectada</h2>
                  <Link to="/carteiras">Trocar carteira</Link>
                </div>
                <div className="registered-wallets">
                  {wallets.data?.map((wallet) => (
                    <label className="registered-wallet" key={wallet.id}>
                      <input
                        type="radio"
                        name="walletId"
                        value={wallet.id}
                        checked={selectedWallet?.id === wallet.id}
                        onChange={() => selectWallet(wallet.id)}
                      />
                      <div>
                        <b>{wallet.label}</b>
                        <p>
                          {wallet.address.length > 20
                            ? wallet.address.slice(0, 7) + '…' + wallet.address.slice(-4)
                            : wallet.address}
                        </p>
                        <p>Rede {wallet.network}</p>
                      </div>
                    </label>
                  ))}
                </div>
                <h2>Carteira e rede</h2>
                <div className="wallet-provider-cards">
                  {(['WalletConnect', 'MetaMask', 'Coinbase Wallet'] as const).map((provider) => {
                    const available = wallets.data?.find(
                      (w) => (w.provider ?? 'MetaMask') === provider,
                    )
                    return (
                      <label
                        className={'provider-card ' + (!available ? 'unavailable-provider' : '')}
                        key={provider}
                      >
                        <span className="provider-symbol">
                          {provider === 'Coinbase Wallet' ? 'C' : provider[0]}
                        </span>
                        <span>{provider}</span>
                        <input
                          type="radio"
                          name="provider"
                          aria-label={provider}
                          disabled={!available}
                          checked={(selectedWallet?.provider ?? 'MetaMask') === provider}
                          onChange={() => {
                            if (available) selectWallet(available.id)
                          }}
                        />
                      </label>
                    )
                  })}
                </div>
                {wallets.data &&
                  wallets.data.length > 0 &&
                  new Set(wallets.data.map((w) => w.provider ?? 'MetaMask')).size < 3 && (
                    <p className="provider-hint">
                      Provedores sem carteira cadastrada ficam indisponíveis.{' '}
                      <Link to="/carteiras">Cadastrar carteira</Link>
                    </p>
                  )}
              </div>
              <div className="connection-controls">
                <Button
                  variant="outline"
                  disabled={!selectedWallet || connection === 'connecting'}
                  onClick={() => {
                    setConnection(connection === 'connected' ? 'disconnected' : 'connecting')
                    setReview(null)
                  }}
                >
                  {connection === 'connecting'
                    ? 'Conectando…'
                    : connection === 'connected'
                      ? 'Desconectar carteira'
                      : 'Conectar carteira'}
                </Button>
                <button
                  type="button"
                  className="simulate-refusal text-xs text-text-secondary"
                  onClick={() => {
                    setConnection('refused')
                    setReview(null)
                  }}
                >
                  Simular recusa
                </button>
                <p role="status">
                  {connection === 'refused'
                    ? 'Conexão recusada. Tente conectar novamente.'
                    : connection === 'connected'
                      ? 'Carteira conectada na simulação.'
                      : connection === 'connecting'
                        ? 'Conectando carteira simulada…'
                        : 'Conexão simulada. Nenhuma transação real.'}
                </p>
              </div>
              <div ref={quoteFeedback} tabIndex={-1} aria-live="polite">
                {previousQuote && (
                  <p className="quote-diff">
                    A cotação mudou: total anterior {eth(previousQuote.total)} ETH → total atual{' '}
                    {eth(quote.data.total)} ETH. Revise e confirme novamente.
                  </p>
                )}
                {quote.data.issues.map((issue) => (
                  <p key={issue.nftId + issue.code} className="form-error">
                    {issue.message}
                  </p>
                ))}
              </div>
              {quote.data.issues.some((issue) => issue.code === 'price_changed') && (
                <Button
                  ref={acceptTrigger}
                  disabled={accept.isPending}
                  onClick={() => {
                    setPreviousQuote(quote.data)
                    accept.mutate()
                  }}
                >
                  Aceitar novos valores
                </Button>
              )}
              <div className="mobile-checkout-total">
                Total: <strong>{eth(quote.data.total)} ETH</strong>
              </div>
              <Button
                type="submit"
                form="collector-form"
                className="confirm-checkout"
                ref={reviewTrigger}
                aria-label="Revisar compra"
                disabled={
                  !selectedWallet ||
                  create.isPending ||
                  quote.isFetching ||
                  quote.data.issues.length > 0 ||
                  !!attempt
                }
              >
                Confirmar compra
              </Button>
              {accept.isError && <Failure error={accept.error} />}
            </aside>
            <button
              type="button"
              className="toggle-collector"
              aria-expanded={showCollector}
              aria-controls="collector-form"
              onClick={() => setShowCollector(!showCollector)}
            >
              {showCollector ? 'Ocultar dados do colecionador' : 'Editar dados do colecionador'}
            </button>
          </div>
        )
      )}
      <Dialog
        open={!!review}
        onOpenChange={(open) => {
          if (!open) setReview(null)
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (acceptTrigger.current && !acceptTrigger.current.disabled)
              acceptTrigger.current.focus()
            else if (reviewTrigger.current && !reviewTrigger.current.disabled)
              reviewTrigger.current.focus()
            else quoteFeedback.current?.focus()
          }}
        >
          <DialogTitle className="mb-4 text-xl font-bold">Revise sua compra</DialogTitle>
          <DialogDescription className="mb-6 text-text-secondary">
            Confira os itens e os valores. A cotação será revalidada antes do envio.
          </DialogDescription>
          {quote.data && <QuoteSummary quote={quote.data} />}
          <p className="my-4">Rede: {review?.network}</p>
          {connection !== 'connected' && (
            <Button
              className="mb-4 w-full"
              disabled={connection === 'connecting'}
              onClick={() => setConnection('connecting')}
            >
              {connection === 'connecting' ? 'Conectando…' : 'Conectar carteira'}
            </Button>
          )}
          <Button
            className="w-full"
            disabled={create.isPending || !review || quote.isFetching || connection !== 'connected'}
            onClick={() => {
              void confirm()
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
