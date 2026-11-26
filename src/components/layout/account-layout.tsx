import { type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Download,
  Heart,
  LogOut,
  MapPin,
  ShoppingCart,
  TrendingUp,
  TriangleAlert,
  User,
} from 'lucide-react'
import { useLogout } from '@/features/auth/hooks'

export function AccountLayout({
  active,
  children,
}: {
  active: 'dados' | 'carteiras' | 'favoritos'
  children: ReactNode
}) {
  const logout = useLogout()
  return (
    <div className="account-layout">
      <aside className="account-menu">
        <h2>Meu perfil</h2>
        <nav aria-label="Minha conta">
          <Link
            activeProps={{ className: '' }}
            to="/perfil"
            className={active === 'dados' ? 'active' : ''}
          >
            <User size={18} />
            Dados do perfil
          </Link>
          <Link
            activeProps={{ className: '' }}
            to="/carteiras"
            className={active === 'carteiras' ? 'active' : ''}
          >
            <MapPin size={18} />
            Carteiras
          </Link>
          <button disabled>
            <ShoppingCart size={18} />
            Atividade <small>em breve</small>
          </button>
          <Link
            activeProps={{ className: '' }}
            to="/perfil"
            search={{ section: 'favoritos' }}
            className={active === 'favoritos' ? 'active' : ''}
          >
            <Heart size={18} />
            Lista de interesse
          </Link>
          <button disabled>
            <TrendingUp size={18} />
            Ofertas <small>em breve</small>
          </button>
          <button disabled>
            <Download size={18} />
            Arquivos baixados <small>em breve</small>
          </button>
          <button disabled>
            <TriangleAlert size={18} />
            Suporte <small>em breve</small>
          </button>
          <button
            className="account-logout"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
          >
            <LogOut size={18} />
            Sair
          </button>
        </nav>
      </aside>
      <div className="account-content">{children}</div>
    </div>
  )
}
