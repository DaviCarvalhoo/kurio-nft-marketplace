import { createRootRouteWithContext, Link, Outlet, useRouter } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/app-layout'
import { Failure } from '@/components/layout/feedback'
import { Button } from '@/components/ui/button'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: () => (
    <AppLayout>
      <Outlet />
    </AppLayout>
  ),
  notFoundComponent: () => (
    <>
      <h1>Página não encontrada</h1>
      <p className="mb-6">Este endereço não faz parte da Kurio.</p>
      <Button asChild>
        <Link to="/">Voltar ao início</Link>
      </Button>
    </>
  ),
  errorComponent: RootError,
})
// Falha antes da página carregar (ex.: sessão indisponível): mantém o layout e refaz o carregamento da rota.
function RootError({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter()
  return (
    <AppLayout>
      <h1>Não foi possível carregar esta página</h1>
      <Failure
        error={error}
        retry={() => {
          reset()
          void router.invalidate()
        }}
      />
    </AppLayout>
  )
}
