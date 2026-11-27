import { Link, useNavigate } from '@tanstack/react-router'
import { useRef, type MouseEvent } from 'react'
import { MailCheck } from 'lucide-react'
import { useOrder } from '../hooks'
import { QuoteItems, QuoteSummary } from '@/features/cart/components/cart-page'
import { Failure, Loading } from '@/components/layout/feedback'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { eth } from '@/lib/money'

export function OrderPage({ id }: { id: string }) {
  const query = useOrder(id)
  const navigate = useNavigate()
  const explorer = useRef<HTMLDetailsElement>(null)
  const openExplorer = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    if (!explorer.current) return
    explorer.current.open = true
    explorer.current.querySelector('summary')?.focus()
    explorer.current.scrollIntoView({ block: 'nearest' })
  }
  if (query.isPending) return <Loading />
  if (query.isError)
    return (
      <Failure
        error={query.error}
        retry={() => {
          void query.refetch()
        }}
      />
    )
  const order = query.data
  if (order.status !== 'confirmed')
    return (
      <div className="order-state">
        <h1>{order.status === 'declined' ? 'Pagamento recusado' : 'Pedido pendente'}</h1>
        <p role="status">
          {order.status === 'declined'
            ? 'O pagamento foi recusado. Seus itens foram preservados no carrinho.'
            : 'Aguardando o resultado. Você pode recarregar esta página para recuperar o pedido.'}
        </p>
        <p className="text-text-secondary mt-4">Pedido: {order.id}</p>
        <Link to={order.status === 'declined' ? '/carrinho' : '/'} className="text-text-accent">
          {order.status === 'declined' ? 'Voltar ao carrinho' : 'Continuar explorando'}
        </Link>
      </div>
    )
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) void navigate({ to: '/' })
      }}
    >
      <DialogContent className="receipt-dialog md:translate-y-0 max-md:translate-x-0 max-md:translate-y-0">
        <div className="receipt-heading">
          <MailCheck size={80} strokeWidth={1} />
          <DialogTitle>
            <span className="sr-only">Pedido confirmado</span>
            <span aria-hidden="true">Seus NFTs agora estão na sua carteira</span>
          </DialogTitle>
          <DialogDescription className="sr-only">
            Pedido confirmado na simulação. Recibo com valores e itens registrados no momento da
            compra.
          </DialogDescription>
        </div>
        <div className="receipt-meta">
          <div>
            <b>ID da transação</b>
            <a href="#explorador-simulado" onClick={openExplorer}>
              {order.txHash?.slice(0, 12)}…{order.txHash?.slice(-4)}
            </a>
          </div>
          <div>
            <b>Data</b>
            <span>{new Date(order.createdAt).toLocaleDateString('pt-BR')}</span>
          </div>
          <div>
            <b>Total</b>
            <span>{eth(order.snapshot.total)} ETH</span>
          </div>
          <div>
            <b>Carteira</b>
            <span>{order.wallet.provider ?? order.wallet.label}</span>
          </div>
        </div>
        <div className="receipt-body">
          <h2>Detalhes da transação</h2>
          <div className="receipt-table-head">
            <span>NFTs</span>
            <span>Edições</span>
            <span>Subtotal</span>
          </div>
          <QuoteItems items={order.snapshot.items} />
          <QuoteSummary quote={order.snapshot} receipt />
          <p className="receipt-message">
            Transação confirmada na {order.network}. A propriedade foi transferida para sua carteira
            conectada e registrada na rede simulada.
          </p>
          <Button asChild>
            <a href="#explorador-simulado" onClick={openExplorer}>
              Ver no explorador simulado
            </a>
          </Button>
          <details id="explorador-simulado" ref={explorer}>
            <summary>Explorador simulado · detalhes</summary>
            <p className="break-all">Transação simulada: {order.txHash}</p>
            <p>Pedido: {order.id}</p>
            <p>Este registro é uma simulação local, sem transação em blockchain.</p>
          </details>
        </div>
      </DialogContent>
    </Dialog>
  )
}
