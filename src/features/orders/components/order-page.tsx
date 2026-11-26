import { Link } from '@tanstack/react-router'
import { useOrder } from '../hooks'
import { QuoteSummary } from '@/features/cart/components/cart-page'
import { Failure, Loading } from '@/components/layout/feedback'

export function OrderPage({ id }: { id: string }) {
  const query = useOrder(id)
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
  return (
    <div className="mx-auto max-w-2xl stack">
      <h1 className="mb-0">
        {order.status === 'confirmed'
          ? 'Pedido confirmado'
          : order.status === 'declined'
            ? 'Pagamento recusado'
            : 'Pedido pendente'}
      </h1>
      <p role="status">
        {order.status === 'confirmed'
          ? 'Seu pedido foi confirmado pela simulação.'
          : order.status === 'declined'
            ? 'O pagamento foi recusado. Seus itens foram preservados no carrinho.'
            : 'Aguardando o resultado. Você pode recarregar esta página para recuperar o pedido.'}
      </p>
      <p className="break-all text-xs text-text-secondary">Pedido: {order.id}</p>
      <div className="panel stack">
        {order.snapshot.items.map((item) => (
          <div key={`${item.nftId}:${item.editionId}`}>
            <p>
              {item.quantity} × {item.name}
            </p>
            <p className="text-xs text-text-secondary">
              {item.editionLabel} · {item.unitPriceEth} ETH por unidade
            </p>
          </div>
        ))}
        <QuoteSummary quote={order.snapshot} />
      </div>
      <p>
        Carteira: {order.wallet.label} · {order.network}
      </p>
      {order.status === 'confirmed' && (
        <>
          <p className="break-all">Transação simulada: {order.txHash}</p>
          <p className="text-xs text-text-secondary">
            Referência de exploração fictícia: {order.explorerUrl}
          </p>
        </>
      )}
      <Link to={order.status === 'declined' ? '/carrinho' : '/'} className="text-text-accent">
        {order.status === 'declined' ? 'Voltar ao carrinho' : 'Continuar explorando'}
      </Link>
    </div>
  )
}
