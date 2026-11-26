import { createFileRoute } from '@tanstack/react-router'
import { ProfilePage } from '@/features/profile/components/profile-page'
import { requireAuth } from '@/lib/router-auth'
export const Route = createFileRoute('/perfil')({ beforeLoad: requireAuth, component: ProfilePage })
