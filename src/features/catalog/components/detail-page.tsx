import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Heart } from 'lucide-react'
import { useNft } from '../hooks'
import { useSession } from '@/features/auth/hooks'
import { useFavorites } from '@/features/favorites/hooks'
import { useCartMutation } from '@/features/cart/hooks'
import { imageUrl } from '@/assets/images'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Failure, Loading } from '@/components/layout/feedback'
import { eth } from '@/lib/money'
import { errorMessage } from '@/lib/http'

export function DetailPage({ id }: { id: string }) {
  const query = useNft(id)
  const [editionId, setEditionId] = useState('standard')
  const [quantity, setQuantity] = useState(1)
  const cart = useCartMutation()
  const favorites = useFavorites()
  const { data: session } = useSession()
  if (query.isPending) return <Loading cards={2} />
  if (query.isError)
    return (
      <Failure
        error={query.error}
        retry={() => {
          void query.refetch()
        }}
      />
    )
  const nft = query.data
  const edition = nft.editions.find((value) => value.id === editionId) ?? nft.editions[0]
  const favorite = favorites.data?.nftIds.includes(nft.id) ?? false
  return (
    <>
      <Link to="/" className="mb-6 inline-block text-text-accent">
        Voltar ao catálogo
      </Link>
      <div className="grid items-start gap-10 md:grid-cols-2">
        <img
          src={imageUrl(nft.images[0].src, 800)}
          srcSet={`${imageUrl(nft.images[0].src, 400)} 400w, ${imageUrl(nft.images[0].src, 800)} 800w, ${imageUrl(nft.images[0].src, 1200)} 1200w`}
          sizes="(min-width:768px) 50vw, 100vw"
          alt={nft.images[0].alt}
          width={800}
          height={800}
          className="w-full rounded-xl"
        />
        <div className="stack">
          <h1 className="mb-0">{nft.name}</h1>
          <p className="text-text-secondary">
            {nft.collection} · {nft.network} · {nft.creator}
          </p>
          <p>{nft.description}</p>
          <fieldset>
            <legend className="mb-3 font-bold">Edição</legend>
            <RadioGroup
              value={edition.id}
              onValueChange={(value) => {
                setEditionId(value)
                setQuantity(1)
              }}
              className="stack gap-3"
            >
              {nft.editions.map((item) => (
                <div className="flex items-center gap-3" key={item.id}>
                  <RadioGroupItem
                    id={`edition-${item.id}`}
                    value={item.id}
                    disabled={!item.available}
                  />
                  <Label htmlFor={`edition-${item.id}`}>
                    {item.label} — {item.available ? `${item.available} disponíveis` : 'Esgotada'}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </fieldset>
          <p className="text-2xl font-bold text-text-accent">{eth(edition.priceEth)} ETH</p>
          <div className="field">
            <Label htmlFor="quantity">
              Quantidade (máximo {Math.min(edition.maxPerOrder, edition.available)})
            </Label>
            <Input
              id="quantity"
              type="number"
              min={1}
              max={Math.min(edition.maxPerOrder, edition.available)}
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value))}
            />
          </div>
          <Button
            disabled={
              cart.isPending ||
              !edition.available ||
              !Number.isInteger(quantity) ||
              quantity < 1 ||
              quantity > Math.min(edition.maxPerOrder, edition.available)
            }
            onClick={() =>
              cart.mutate(
                { type: 'add', item: { nftId: nft.id, editionId: edition.id, quantity } },
                {
                  onSuccess: () => toast.success('NFT adicionado ao carrinho.'),
                  onError: (error) => toast.error(errorMessage(error)),
                },
              )
            }
          >
            Adicionar ao carrinho
          </Button>
          {session ? (
            <Button
              variant="outline"
              disabled={favorites.toggle.isPending}
              aria-pressed={favorite}
              onClick={() =>
                favorites.toggle.mutate(
                  { nftId: nft.id, active: !favorite },
                  { onError: (error) => toast.error(errorMessage(error)) },
                )
              }
            >
              <Heart size={16} fill={favorite ? 'currentColor' : 'none'} />
              {favorite ? 'Remover favorito' : 'Favoritar'}
            </Button>
          ) : (
            <Link to="/entrar" search={{ redirect: `/nft/${nft.id}` }} className="text-text-accent">
              Entre para favoritar
            </Link>
          )}
          <Button variant="outline" asChild>
            <Link to="/carrinho">Ver carrinho</Link>
          </Button>
        </div>
      </div>
    </>
  )
}
