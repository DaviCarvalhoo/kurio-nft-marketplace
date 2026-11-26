import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { AuthPage } from '@/features/auth/components/auth-page'
const searchSchema = z.object({ redirect: z.string().optional() })
export const Route = createFileRoute('/cadastro')({
  validateSearch: (search) => searchSchema.parse(search),
  component: Page,
})
function Page() {
  return <AuthPage signup destination={Route.useSearch().redirect} />
}
