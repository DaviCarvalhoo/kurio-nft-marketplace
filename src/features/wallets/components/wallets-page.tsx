import { useState } from 'react'
import { toast } from 'sonner'
import { useWallets, useSaveWallet } from '../hooks'
import { walletInputSchema, type Wallet, type Network } from '@/contracts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Failure, Loading } from '@/components/layout/feedback'

function WalletForm({ wallet, kind }: { wallet?: Wallet; kind: 'primary' | 'secondary' }) {
  const mutation = useSaveWallet()
  const [network, setNetwork] = useState<Network>(wallet?.network ?? 'Ethereum')
  const [error, setError] = useState('')
  return (
    <form
      className="panel stack"
      aria-describedby={`${kind}-feedback`}
      onSubmit={(event) => {
        event.preventDefault()
        const result = walletInputSchema.safeParse({
          ...Object.fromEntries(new FormData(event.currentTarget)),
          kind,
          network,
        })
        if (!result.success) {
          setError(result.error.issues.map((issue) => issue.message).join(' '))
          return
        }
        setError('')
        mutation.mutate(
          { ...result.data, id: wallet?.id },
          { onSuccess: () => toast.success('Carteira salva.') },
        )
      }}
    >
      <h2>Carteira {kind === 'primary' ? 'principal' : 'secundária'}</h2>
      <div className="field">
        <Label htmlFor={`${kind}-label`}>Nome da carteira</Label>
        <Input
          id={`${kind}-label`}
          name="label"
          required
          minLength={2}
          maxLength={60}
          defaultValue={wallet?.label ?? ''}
        />
      </div>
      <div className="field">
        <Label htmlFor={`${kind}-address`}>Endereço</Label>
        <Input
          id={`${kind}-address`}
          name="address"
          required
          maxLength={100}
          defaultValue={wallet?.address ?? ''}
          spellCheck={false}
          aria-describedby={`${kind}-feedback`}
        />
      </div>
      <div className="field">
        <Label htmlFor={`${kind}-network`}>Rede da carteira</Label>
        <Select value={network} onValueChange={(value) => setNetwork(value as Network)}>
          <SelectTrigger id={`${kind}-network`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {['Ethereum', 'Polygon', 'Solana'].map((value) => (
              <SelectItem value={value} key={value}>
                {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div id={`${kind}-feedback`} aria-live="polite">
        {error && <p className="form-error">{error}</p>}
        {mutation.isError && <Failure error={mutation.error} />}
      </div>
      <Button type="submit" disabled={mutation.isPending}>
        {wallet ? 'Salvar carteira' : 'Cadastrar carteira'}
      </Button>
    </form>
  )
}
export function WalletsPage() {
  const query = useWallets()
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
  return (
    <>
      <h1>Minhas carteiras</h1>
      <p className="mb-8 text-text-secondary">
        Use endereços fictícios. Todas as conexões e transações são simuladas.
      </p>
      <div className="grid items-start gap-8 md:grid-cols-2">
        {(['primary', 'secondary'] as const).map((kind) => {
          const wallet = query.data.find((value) => value.kind === kind)
          return <WalletForm key={wallet?.id ?? kind} kind={kind} wallet={wallet} />
        })}
      </div>
    </>
  )
}
