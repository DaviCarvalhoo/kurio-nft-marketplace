import { useEffect, useState, type ReactNode } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { Menu, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Toaster } from '@/components/ui/sonner'
import { endSession, useLogout, useSession } from '@/features/auth/hooks'
import { useCart } from '@/features/cart/hooks'
import { connectRealtime, disconnectRealtime } from '@/lib/realtime'
import { queryClient } from '@/lib/query-client'

export function AppLayout({ children }: { children: ReactNode }) {
  const session = useSession()
  const cart = useCart()
  const logout = useLogout()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!session.isPending)
      connectRealtime(session.data?.user.id ?? null, session.data?.token ?? null)
    return disconnectRealtime
  }, [session.data?.user.id, session.data?.token, session.isPending])
  useEffect(() => {
    const expired = () => {
      endSession()
      toast.error('Sua sessão expirou. Entre novamente para continuar.')
    }
    const changed = () => {
      void router.invalidate()
    }
    const reset = () => {
      queryClient.clear()
      endSession()
      void router.navigate({ to: '/' })
    }
    const realtime = (event: Event) => setNotice((event as CustomEvent<string>).detail)
    window.addEventListener('kurio:session-expired', expired)
    window.addEventListener('kurio:auth-changed', changed)
    window.addEventListener('kurio:notice', realtime)
    window.addEventListener('kurio:reset', reset)
    return () => {
      window.removeEventListener('kurio:session-expired', expired)
      window.removeEventListener('kurio:auth-changed', changed)
      window.removeEventListener('kurio:notice', realtime)
      window.removeEventListener('kurio:reset', reset)
    }
  }, [router])
  const nav = (
    <>
      <Link to="/" className="hover:text-text-accent">
        Início
      </Link>
      <Link to="/perfil" className="hover:text-text-accent">
        Meu perfil
      </Link>
      <Link to="/carteiras" className="hover:text-text-accent">
        Carteiras
      </Link>
      <Link to="/dev/mocks" className="text-text-secondary hover:text-text-accent">
        Cenários
      </Link>
    </>
  )
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:z-60 focus:bg-primary focus:p-4 focus:text-ink"
      >
        Ir para o conteúdo
      </a>
      <header className="container-page flex min-h-20 items-center justify-between gap-4 border-b">
        <Link to="/" className="text-sm font-bold tracking-[1.4px]">
          KURIO
        </Link>
        <nav aria-label="Principal" className="hidden gap-7 lg:flex">
          {nav}
        </nav>
        <div className="flex items-center gap-3">
          <Link
            to="/carrinho"
            aria-label={`Carrinho, ${cart.data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0} itens`}
            className="flex items-center gap-1 p-2"
          >
            <ShoppingBag size={22} />
            <span className="text-text-accent">
              {cart.data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0}
            </span>
          </Link>
          {session.data ? (
            <Button size="sm" disabled={logout.isPending} onClick={() => logout.mutate()}>
              Sair
            </Button>
          ) : (
            <Button size="sm" asChild>
              <Link to="/entrar">Entrar</Link>
            </Button>
          )}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button className="lg:hidden" variant="ghost" size="icon" aria-label="Abrir menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetTitle className="mb-4 text-xl font-bold">Navegação</SheetTitle>
              <SheetDescription className="mb-6 text-text-secondary">
                Explore a Kurio e sua conta.
              </SheetDescription>
              <nav onClick={() => setMenuOpen(false)} aria-label="Menu móvel" className="stack">
                {nav}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main id="conteudo" className="container-page min-h-[70dvh] py-10">
        {notice && (
          <div
            role="status"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface-dark p-4"
          >
            <p>{notice}</p>
            <Button size="sm" variant="outline" onClick={() => setNotice('')}>
              Dispensar
            </Button>
          </div>
        )}
        {children}
      </main>
      <footer className="container-page mt-16 border-t py-8 text-xs text-text-secondary">
        © 2026 Kurio. Propriedade digital para todos.{' '}
        <span className="mt-3 block">Demonstração com NFTs, carteiras e pagamentos simulados.</span>
      </footer>
      <Toaster />
    </>
  )
}
