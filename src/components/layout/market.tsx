import { useState, type ComponentProps, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'

import { ArrowLeft, Eye, EyeOff, Heart, Minus, Plus, ShoppingCart } from 'lucide-react'
import { toast } from 'sonner'
import type { Nft } from '@/contracts'

import { useSession } from '@/features/auth/hooks'
import { useFavorites } from '@/features/favorites/hooks'
import { imageUrl } from '@/assets/images'
import { Input } from '@/components/ui/input'
import { eth } from '@/lib/money'
import { errorMessage } from '@/lib/http'

export function NftImage({
  asset,
  alt,
  high = false,
  priority = high,
  ...props
}: ComponentProps<'img'> & { asset: string; high?: boolean; priority?: boolean }) {
  return (
    <img
      src={imageUrl(asset, high ? 800 : 400)}
      srcSet={[400, 800, 1200]
        .map((size) => `${imageUrl(asset, size as 400 | 800 | 1200)} ${size}w`)
        .join(', ')}
      sizes={high ? '(min-width: 768px) 450px, 100vw' : '(min-width: 1024px) 258px, 45vw'}
      alt={alt}
      width={high ? 800 : 400}
      height={high ? 800 : 400}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      {...props}
    />
  )
}
export function FavoriteButton({ nft, compact = false }: { nft: Nft; compact?: boolean }) {
  const { data: session } = useSession()
  const favorites = useFavorites()
  const active = favorites.data?.nftIds.includes(nft.id) ?? false
  const label = active ? 'Remover favorito' : 'Favoritar'
  return session ? (
    <button
      className={compact ? 'favorite-icon' : 'favorite-button'}
      aria-label={label}
      aria-pressed={active}
      disabled={favorites.toggle.isPending}
      onClick={() =>
        favorites.toggle.mutate(
          { nftId: nft.id, active: !active },
          { onError: (error) => toast.error(errorMessage(error)) },
        )
      }
    >
      <Heart size={20} fill={active ? 'currentColor' : 'none'} />
      {!compact && label}
    </button>
  ) : (
    <Link
      className={compact ? 'favorite-icon' : 'favorite-button'}
      aria-label="Entre para favoritar"
      to="/entrar"
      search={{ redirect: `/nft/${nft.id}` }}
    >
      <Heart size={20} />
      {!compact && 'Favoritar'}
    </Link>
  )
}
export function NftCard({
  nft,
  favorite = false,
  priority = false,
}: {
  nft: Nft
  favorite?: boolean
  /** Cards da primeira dobra: carregamento imediato (candidatos a LCP no mobile). */
  priority?: boolean
}) {
  return (
    <article className="nft-card">
      <Link to="/nft/$nftId" params={{ nftId: nft.id }} className="nft-card-link">
        <div className="nft-art">
          <NftImage
            asset={nft.images[0].src}
            alt={`${nft.name} — ${nft.collection}`}
            priority={priority}
          />
        </div>
        <h3>{nft.name}</h3>
        <p>
          {eth(nft.editions[0].priceEth)} ETH{' '}
          {nft.editions[0].previousPriceEth && (
            <del>{eth(nft.editions[0].previousPriceEth)} ETH</del>
          )}
        </p>
      </Link>
      {favorite && <FavoriteButton nft={nft} compact />}
    </article>
  )
}
export function Stepper({
  value,
  max,
  disabled,
  onChange,
  label = 'Quantidade',
}: {
  value: number
  max: number
  disabled?: boolean
  onChange: (value: number) => void
  label?: string
}) {
  return (
    <div className="stepper">
      <button
        aria-label={`Diminuir ${label.toLowerCase()}`}
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={16} />
      </button>
      <input
        aria-label={label}
        type="number"
        min={1}
        max={max}
        value={value}
        onChange={(event) => {
          const n = Number(event.target.value)
          if (Number.isInteger(n) && n >= 1 && n <= max) onChange(n)
        }}
      />
      <button
        aria-label={`Aumentar ${label.toLowerCase()}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  )
}
export function PasswordInput(props: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="password-input">
      <Input {...props} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <Eye size={18} /> : <EyeOff size={18} />}
      </button>
    </div>
  )
}
// O Figma mostra o ENS com o sufixo .eth fixo: o visitante digita só o nome.
export function EnsInput({
  value,
  onChange,
  ...props
}: Omit<ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  value?: string
  onChange: (value: string) => void
}) {
  return (
    <div className="ens-input">
      <Input
        {...props}
        value={(value ?? '').replace(/\.eth$/i, '')}
        placeholder="seunome"
        autoCapitalize="none"
        spellCheck={false}
        onChange={(event) => {
          const name = event.target.value
            .replace(/\s/g, '')
            .toLowerCase()
            .replace(/\.eth$/i, '')
          onChange(name ? name + '.eth' : '')
        }}
      />
      <span aria-hidden="true">.eth</span>
    </div>
  )
}
export function Breadcrumb({ children }: { children?: ReactNode }) {
  return (
    <nav className="breadcrumb" aria-label="Caminho da página">
      <Link to="/">Início</Link> /{' '}
      <Link to="/" hash="catalogo">
        Mercado
      </Link>
      {children && <> / {children}</>}
    </nav>
  )
}
export function MobileTitle({ children }: { children: ReactNode }) {
  return (
    <div className="mobile-title">
      <Link to="/" aria-label="Voltar ao início">
        <ArrowLeft size={18} />
      </Link>
      <h1>{children}</h1>
    </div>
  )
}
export function BagIcon() {
  return <ShoppingCart size={22} />
}
