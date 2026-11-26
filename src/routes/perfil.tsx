import { createFileRoute } from '@tanstack/react-router'
import { ProfilePage } from '@/features/profile/components/profile-page'
import { requireAuth } from '@/lib/router-auth'
export const Route = createFileRoute('/perfil')({
  beforeLoad: requireAuth,
  validateSearch: (search: Record<string, unknown>): { section?: string } => ({
    section: search.section === 'favoritos' ? 'favoritos' : undefined,
  }),
  component: ProfilePage,
})
