import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router'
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
  errorComponent: ({ error, reset }) => <Failure error={error} retry={reset} />,
})
