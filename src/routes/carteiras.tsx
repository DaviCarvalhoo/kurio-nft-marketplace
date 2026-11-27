import { createFileRoute } from '@tanstack/react-router'
import { WalletsPage } from '@/features/wallets/components/wallets-page'
import { requireAuth } from '@/lib/router-auth'
export const Route = createFileRoute('/carteiras')({
  validateSearch: (search: Record<string, unknown>): { redirect?: '/checkout' } => ({
    redirect: search.redirect === '/checkout' ? '/checkout' : undefined,
  }),
  beforeLoad: requireAuth,
  component: WalletsRoute,
})

function WalletsRoute() {
  const { redirect } = Route.useSearch()
  return <WalletsPage returnToCheckout={redirect === '/checkout'} />
}
