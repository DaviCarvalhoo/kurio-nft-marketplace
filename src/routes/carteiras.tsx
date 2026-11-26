import { createFileRoute } from '@tanstack/react-router'
import { WalletsPage } from '@/features/wallets/components/wallets-page'
import { requireAuth } from '@/lib/router-auth'
export const Route = createFileRoute('/carteiras')({
  beforeLoad: requireAuth,
  component: WalletsPage,
})
