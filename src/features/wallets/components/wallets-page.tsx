import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { applyFieldErrors } from '@/lib/http'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useWallets, useSaveWallet } from '../hooks'
import { walletInputSchema, type Wallet, type WalletInput } from '@/contracts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Failure, Loading } from '@/components/layout/feedback'
import { AccountLayout } from '@/components/layout/account-layout'
import { EnsInput } from '@/components/layout/market'

function WalletForm({
  wallet,
  kind,
  onSaved,
}: {
  wallet?: Wallet
  kind: 'primary' | 'secondary'
  onSaved?: () => void
}) {
  const mutation = useSaveWallet()
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<WalletInput>({
    resolver: zodResolver(walletInputSchema),
    defaultValues: {
      kind,
      network: wallet?.network ?? 'Ethereum',
      label: wallet?.label ?? '',
      address: wallet?.address ?? '',
      provider: wallet?.provider ?? 'MetaMask',
      displayName: wallet?.displayName ?? '',
      profileName: wallet?.profileName ?? '',
      secondaryAddress: wallet?.secondaryAddress ?? '',
      referral: wallet?.referral ?? '',
      email: wallet?.email ?? '',
      ens: wallet?.ens ?? '',
    },
  })
  const field = (
    name:
      | 'label'
      | 'address'
      | 'displayName'
      | 'profileName'
      | 'secondaryAddress'
      | 'referral'
      | 'email'
      | 'ens',
    label: string,
    required = false,
    placeholder?: string,
  ) => (
    <div className="field">
      <label htmlFor={kind + '-' + name}>
        {label}
        {required && <span className="required-mark">*</span>}
      </label>
      {name === 'ens' ? (
        <Controller
          control={control}
          name="ens"
          render={({ field: ens }) => (
            <EnsInput
              id={kind + '-ens'}
              name={ens.name}
              ref={ens.ref}
              value={ens.value}
              onChange={ens.onChange}
              onBlur={ens.onBlur}
              aria-invalid={!!errors.ens}
              aria-describedby={errors.ens ? kind + '-ens-error' : undefined}
            />
          )}
        />
      ) : (
        <Input
          id={kind + '-' + name}
          placeholder={placeholder}
          type={name === 'email' ? 'email' : 'text'}
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? kind + '-' + name + '-error' : undefined}
          {...register(name)}
        />
      )}
      {errors[name] && (
        <p className="form-error" id={kind + '-' + name + '-error'}>
          {errors[name]?.message}
        </p>
      )}
    </div>
  )
  return (
    <form
      className="wallet-form"
      noValidate
      onSubmit={handleSubmit((data) =>
        mutation.mutate(
          { ...data, id: wallet?.id },
          {
            onSuccess: () => {
              toast.success('Carteira salva.')
              onSaved?.()
            },
            onError: (error) => applyFieldErrors(error, setError),
          },
        ),
      )}
    >
      <div className="form-columns">
        {field('displayName', 'Nome de exibição')}
        {field('label', 'Apelido da carteira', true)}
        <div className="field">
          <label htmlFor={kind + '-network'}>
            Rede<span className="required-mark">*</span>
          </label>
          <select id={kind + '-network'} {...register('network')}>
            {['Ethereum', 'Polygon', 'Solana'].map((network) => (
              <option key={network}>{network}</option>
            ))}
          </select>
        </div>
        {field('profileName', 'Nome do perfil')}
        {field('address', 'Endereço da carteira', true, 'Endereço 0x da carteira')}
        {field(
          'secondaryAddress',
          'Carteira secundária (opcional)',
          false,
          'ENS ou carteira secundária (opcional)',
        )}
        <div className="field">
          <label htmlFor={kind + '-provider'}>
            Tipo de carteira<span className="required-mark">*</span>
          </label>
          <select id={kind + '-provider'} {...register('provider')}>
            <option>MetaMask</option>
            <option>Coinbase Wallet</option>
            <option>WalletConnect</option>
          </select>
        </div>
        {field('referral', 'Código de indicação')}
        {field('email', 'E-mail')}
        {field('ens', 'Nome ENS')}
      </div>
      {mutation.isError && <Failure error={mutation.error} />}
      <Button type="submit" disabled={mutation.isPending}>
        {wallet ? 'Salvar carteira' : 'Cadastrar carteira'}
      </Button>
    </form>
  )
}
export function WalletsPage({ returnToCheckout = false }: { returnToCheckout?: boolean }) {
  const navigate = useNavigate()
  const query = useWallets()
  const [addSecondary, setAddSecondary] = useState(false)
  const onSaved = returnToCheckout
    ? () => {
        void navigate({ to: '/checkout' })
      }
    : undefined
  if (query.isPending)
    return (
      <AccountLayout active="carteiras">
        <Loading cards={2} />
      </AccountLayout>
    )
  if (query.isError)
    return (
      <AccountLayout active="carteiras">
        <Failure
          error={query.error}
          retry={() => {
            void query.refetch()
          }}
        />
      </AccountLayout>
    )
  const primary = query.data.find((wallet) => wallet.kind === 'primary')
  const secondary = query.data.find((wallet) => wallet.kind === 'secondary')
  return (
    <AccountLayout active="carteiras">
      <section>
        <div className="wallet-section-heading">
          <h1>Carteira principal</h1>
        </div>
        <p className="wallet-description">
          Estas carteiras ficam disponíveis no pagamento e para receber NFTs comprados.
        </p>
        <WalletForm
          key={primary?.id ?? 'primary'}
          wallet={primary}
          kind="primary"
          onSaved={onSaved}
        />
      </section>
      <section className="secondary-wallet">
        <div className="wallet-section-heading">
          <h2>Carteira secundária</h2>
          {!secondary && (
            <button
              aria-label={addSecondary ? undefined : 'Adicionar carteira secundária'}
              onClick={() => setAddSecondary(!addSecondary)}
            >
              {addSecondary ? 'Cancelar' : 'Adicionar'}
            </button>
          )}
        </div>
        {secondary || addSecondary ? (
          <WalletForm
            key={secondary?.id ?? 'secondary'}
            wallet={secondary}
            kind="secondary"
            onSaved={onSaved}
          />
        ) : (
          <p>Você ainda não adicionou uma carteira secundária.</p>
        )}
      </section>
    </AccountLayout>
  )
}
