import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useRouter, useRouterState } from '@tanstack/react-router'
import { Heart, Home, LogIn, ScanLine, Search, ShoppingCart, User } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Toaster } from '@/components/ui/sonner'
import { endSession, useLogout, useSession } from '@/features/auth/hooks'
import { useCart } from '@/features/cart/hooks'
import { useNft } from '@/features/catalog/hooks'
import { connectRealtime, disconnectRealtime } from '@/lib/realtime'
import { queryClient } from '@/lib/query-client'
import { catalogSearchSchema } from '@/contracts'
const SiteFooter = lazy(() =>
  import('./site-footer').then((module) => ({ default: module.SiteFooter })),
)
import { editorialNotice } from '@/lib/notices'
import { SimulationLauncher } from '@/features/dev/components/simulation-launcher'

export function AppLayout({ children }: { children: ReactNode }) {
  const session = useSession()
  const cart = useCart()
  const logout = useLogout()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const searchTrigger = useRef<HTMLButtonElement>(null)
  const userMenu = useRef<HTMLDetailsElement>(null)
  const searchTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(searchTimer.current), [])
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
    const realtime = (event: Event) => {
      const message = (event as CustomEvent<string>).detail
      setNotice(message)
      toast.info(message)
    }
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
  const location = useRouterState({ select: (state) => state.location })
  const path = location.pathname
  const nftId = path.startsWith('/nft/') ? decodeURIComponent(path.slice(5)) : ''
  const nft = useNft(nftId, Boolean(nftId))
  useEffect(() => {
    const titles: Record<string, string> = {
      '/carrinho': 'Carrinho',
      '/checkout': 'Pagamento',
      '/entrar': 'Entrar',
      '/cadastro': 'Criar conta',
      '/perfil': 'Meu perfil',
      '/carteiras': 'Carteiras',
    }
    const title = nftId
      ? (nft.data?.name ?? (nft.isError ? 'Página não encontrada' : 'NFT'))
      : path.startsWith('/pedido/')
        ? 'Pedido confirmado'
        : (titles[path] ?? 'Página não encontrada')
    document.title = path === '/' ? 'Kurio — Marketplace de NFTs' : `${title} | Kurio`
  }, [path, nftId, nft.data?.name, nft.isError])
  useEffect(() => {
    if (userMenu.current) userMenu.current.open = false
    setNotice('')
  }, [location.href])
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !userMenu.current?.contains(event.target) &&
        userMenu.current
      )
        userMenu.current.open = false
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && userMenu.current?.open) {
        userMenu.current.open = false
        userMenu.current.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  const auth = path === '/entrar' || path === '/cadastro'
  const account = path === '/perfil' || path === '/carteiras'
  const home = path === '/' || auth
  const favorites = path === '/perfil' && location.searchStr.includes('favoritos')
  const count = cart.data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0
  const searchCatalog = (q: string) => {
    const current = router.state.location
    void router.navigate({
      to: '/',
      search: {
        ...(current.pathname === '/' ? catalogSearchSchema.parse(current.search) : {}),
        q,
        page: 1,
      },
    })
  }
  return (
    <div
      className={`app-shell ${home ? 'is-home' : ''} ${auth ? 'is-auth' : ''} ${account ? 'is-account' : ''} ${path.startsWith('/nft/') ? 'is-detail' : ''} ${path === '/carrinho' ? 'is-cart' : ''} ${path === '/checkout' ? 'is-checkout' : ''} ${path.startsWith('/pedido/') ? 'is-order' : ''}`}
    >
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      <header className="site-header container-page">
        <Link to="/" className="wordmark">
          KURIO
        </Link>
        <nav aria-label="Principal">
          <Link to="/" activeProps={{ className: '' }} className={home || account ? 'active' : ''}>
            Início
          </Link>
          <Link
            to="/"
            hash="catalogo"
            activeProps={{ className: '' }}
            className={!home && !account ? 'active' : ''}
          >
            Mercado
          </Link>
          <button onClick={editorialNotice}>Criadores</button>
          <button onClick={editorialNotice}>Aprenda</button>
        </nav>
        <div className="header-actions">
          <button
            aria-label="Abrir busca"
            onClick={(event) => {
              searchTrigger.current = event.currentTarget
              setMenuOpen(true)
            }}
          >
            <Search size={23} />
          </button>
          <Link to="/carrinho" className="cart-link" aria-label={`Carrinho, ${count} itens`}>
            <ShoppingCart size={24} />
            <span>{count}</span>
          </Link>
          {session.data ? (
            <details className="user-menu" ref={userMenu}>
              <summary aria-label="Menu do usuário">
                {session.data.user.avatar ? (
                  <img src={session.data.user.avatar} alt="Seu avatar" width={30} height={30} />
                ) : (
                  <User size={22} />
                )}
              </summary>
              <div
                onClick={() => {
                  if (userMenu.current) userMenu.current.open = false
                }}
              >
                <Link to="/perfil">Meu perfil</Link>
                <Link to="/carteiras">Carteiras</Link>
                <button disabled={logout.isPending} onClick={() => logout.mutate()}>
                  Sair
                </button>
              </div>
            </details>
          ) : (
            <Button asChild size="sm">
              <Link to="/entrar">
                <LogIn size={18} />
                Entrar
              </Link>
            </Button>
          )}
        </div>
      </header>
      <Sheet
        open={menuOpen}
        onOpenChange={(open) => {
          if (!open) window.clearTimeout(searchTimer.current)
          setMenuOpen(open)
        }}
      >
        <SheetContent
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            searchTrigger.current?.focus()
          }}
        >
          <SheetTitle>Buscar NFTs</SheetTitle>
          <SheetDescription>Encontre obras, coleções e criadores.</SheetDescription>
          <form
            className="stack mt-6"
            onSubmit={(event) => {
              event.preventDefault()
              window.clearTimeout(searchTimer.current)
              const q = String(new FormData(event.currentTarget).get('q'))
              searchCatalog(q)
              setMenuOpen(false)
            }}
          >
            <input
              className="search-input"
              aria-label="Buscar NFTs"
              name="q"
              defaultValue={catalogSearchSchema.parse(location.search).q}
              placeholder="Explorar coleções"
              onChange={(event) => {
                const q = event.target.value
                window.clearTimeout(searchTimer.current)
                searchTimer.current = window.setTimeout(() => {
                  searchCatalog(q)
                }, 350)
              }}
            />
            <Button type="submit">Buscar</Button>
          </form>
        </SheetContent>
      </Sheet>
      <main id="conteudo" className="container-page page-main">
        {notice && (
          <div role="status" className="realtime-notice">
            <p>{notice}</p>
            <Button size="sm" variant="outline" onClick={() => setNotice('')}>
              Dispensar
            </Button>
          </div>
        )}
        {children}
      </main>
      {!account && !auth && !path.startsWith('/pedido/') && (
        <Suspense fallback={<div className="h-96" />}>
          <SiteFooter />
        </Suspense>
      )}
      {((home && !auth) || account) && (
        <nav className="mobile-tabbar" aria-label="Navegação inferior">
          <Link
            to="/"
            aria-label="Início"
            activeProps={{ className: '' }}
            className={path === '/' ? 'active' : ''}
          >
            <Home size={22} fill="currentColor" />
          </Link>
          <Link
            to="/perfil"
            search={{ section: 'favoritos' }}
            aria-label="Favoritos"
            activeProps={{ className: '' }}
            className={favorites ? 'active' : ''}
          >
            <Heart size={23} fill="currentColor" />
          </Link>
          <button
            className="tabbar-center"
            aria-label="Buscar NFTs"
            onClick={(event) => {
              searchTrigger.current = event.currentTarget
              setMenuOpen(true)
            }}
          >
            <ScanLine size={26} />
          </button>
          <Link to="/carrinho" className="tabbar-cart" aria-label={`Carrinho, ${count} itens`}>
            <ShoppingCart size={23} />
            {count > 0 && <span aria-hidden="true">{count}</span>}
          </Link>
          <Link
            to={session.data ? '/perfil' : '/entrar'}
            aria-label="Perfil"
            activeProps={{ className: '' }}
            className={account && !favorites ? 'active' : ''}
          >
            <User size={23} fill="currentColor" />
          </Link>
        </nav>
      )}
      <SimulationLauncher />
      <Toaster />
    </div>
  )
}
