import { createFileRoute } from '@tanstack/react-router'
import { OrderPage } from '@/features/orders/components/order-page'
import { requireAuth } from '@/lib/router-auth'
export const Route = createFileRoute('/pedido/$orderId')({
  beforeLoad: requireAuth,
  component: Page,
})
function Page() {
  return <OrderPage id={Route.useParams().orderId} />
}
