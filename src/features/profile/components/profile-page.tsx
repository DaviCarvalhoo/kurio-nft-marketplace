import { useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Image } from 'lucide-react'
import { toast } from 'sonner'
import { useProfile, useUpdateProfile, useChangePassword } from '../hooks'
import { passwordChangeSchema, profileUpdateSchema, type Profile } from '@/contracts'
import { useNft } from '@/features/catalog/hooks'
import { useFavorites } from '@/features/favorites/hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Failure, Loading } from '@/components/layout/feedback'
import { AccountLayout } from '@/components/layout/account-layout'
import { EnsInput, NftCard, PasswordInput } from '@/components/layout/market'
import { applyFieldErrors, errorMessage } from '@/lib/http'

const passwordFormSchema = passwordChangeSchema
  .extend({ confirmPassword: z.string() })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não coincidem.',
  })
function ProfileForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile()
  const password = useChangePassword()
  const [avatar, setAvatar] = useState(profile.avatar)
  const [avatarError, setAvatarError] = useState('')
  const form = useForm<z.infer<typeof profileUpdateSchema>>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      ...profile,
      username: profile.username ?? '',
      ens: profile.ens ?? '',
      walletAlias: profile.walletAlias ?? '',
    },
  })
  const pass = useForm<z.infer<typeof passwordFormSchema>>({
    resolver: zodResolver(passwordFormSchema),
  })
  const field = (
    name: 'name' | 'username' | 'email' | 'ens' | 'walletAlias',
    label: string,
    required = false,
  ) => (
    <div className="field">
      <label htmlFor={'profile-' + name}>
        {label}
        {required && <span className="required-mark">*</span>}
      </label>
      {name === 'ens' ? (
        <Controller
          control={form.control}
          name="ens"
          render={({ field: ens }) => (
            <EnsInput
              id="profile-ens"
              name={ens.name}
              ref={ens.ref}
              value={ens.value ?? ''}
              onChange={ens.onChange}
              onBlur={ens.onBlur}
              aria-invalid={!!form.formState.errors.ens}
              aria-describedby={form.formState.errors.ens ? 'ens-error' : undefined}
            />
          )}
        />
      ) : (
        <Input
          id={'profile-' + name}
          type={name === 'email' ? 'email' : 'text'}
          aria-invalid={!!form.formState.errors[name]}
          aria-describedby={form.formState.errors[name] ? name + '-error' : undefined}
          {...form.register(name)}
        />
      )}
      {form.formState.errors[name] && (
        <p id={name + '-error'} className="form-error">
          {form.formState.errors[name]?.message}
        </p>
      )}
    </div>
  )
  return (
    <>
      <h1>Perfil do colecionador</h1>
      <form
        noValidate
        onSubmit={form.handleSubmit(async (data) => {
          if (avatarError) return
          const values = pass.getValues()
          const changingPassword = Object.values(values).some(Boolean)
          if (changingPassword && !(await pass.trigger())) return
          update.mutate(
            { ...data, avatar },
            {
              onSuccess: () => {
                toast.success('Perfil atualizado.')
                if (changingPassword)
                  password.mutate(values, {
                    onSuccess: () => {
                      pass.reset()
                      toast.success('Senha alterada.')
                    },
                    onError: (error) => applyFieldErrors(error, pass.setError),
                  })
              },
              onError: (error) => {
                applyFieldErrors(error, form.setError)
                toast.error(errorMessage(error))
              },
            },
          )
        })}
      >
        <div className="form-columns">
          {field('name', 'Nome de exibição', true)}
          {field('username', 'Nome de usuário', true)}
          {field('email', 'E-mail', true)}
          {field('ens', 'Nome ENS')}
          {field('walletAlias', 'Apelido da carteira')}
          <div className="field avatar-field">
            <label htmlFor="avatar">Avatar</label>
            <div>
              {avatar ? (
                <img src={avatar} alt="Prévia do seu avatar" width={50} height={50} />
              ) : (
                <span className="avatar-placeholder">
                  <Image size={22} />
                </span>
              )}
              <label className="avatar-upload" htmlFor="avatar">
                Alterar
              </label>
              <input
                className="sr-only"
                id="avatar"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-describedby="avatar-help avatar-error"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (!file) return
                  if (
                    file.size > 1_000_000 ||
                    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
                  ) {
                    setAvatarError('Escolha uma imagem de até 1 MB nos formatos PNG, JPEG ou WebP.')
                    return
                  }
                  const reader = new FileReader()
                  reader.onload = () => {
                    setAvatar(String(reader.result))
                    setAvatarError('')
                  }
                  reader.readAsDataURL(file)
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setAvatar('')
                  setAvatarError('')
                }}
              >
                Remover
              </button>
            </div>
            <p className="sr-only" id="avatar-help">
              PNG, JPEG ou WebP, até 1 MB.
            </p>
            {avatarError && (
              <p id="avatar-error" className="form-error" role="alert">
                {avatarError}
              </p>
            )}
          </div>
        </div>
        {update.isError && <Failure error={update.error} />}
        <div className="password-form">
          <h2>Alterar senha</h2>
          {(
            [
              ['currentPassword', 'Senha atual'],
              ['newPassword', 'Nova senha'],
              ['confirmPassword', 'Confirmar nova senha'],
            ] as const
          ).map(([name, label]) => (
            <div className="field" key={name}>
              <label htmlFor={name}>{label}</label>
              <PasswordInput
                id={name}
                autoComplete={name === 'currentPassword' ? 'current-password' : 'new-password'}
                aria-invalid={!!pass.formState.errors[name]}
                aria-describedby={pass.formState.errors[name] ? name + '-error' : undefined}
                {...pass.register(name)}
              />
              {pass.formState.errors[name] && (
                <p id={name + '-error'} className="form-error">
                  {pass.formState.errors[name]?.message}
                </p>
              )}
            </div>
          ))}
          {password.isError && <Failure error={password.error} />}
          <Button
            type="submit"
            aria-label="Salvar perfil"
            disabled={password.isPending || update.isPending}
          >
            Salvar
          </Button>
        </div>
      </form>
    </>
  )
}
function FavoritesList() {
  const favorites = useFavorites()
  if (favorites.isPending) return <Loading cards={3} />
  if (favorites.isError)
    return (
      <Failure
        error={favorites.error}
        retry={() => {
          void favorites.refetch()
        }}
      />
    )
  return (
    <>
      <h1>Lista de interesse</h1>
      {!favorites.data?.nftIds.length && <p>Você ainda não favoritou nenhum NFT.</p>}
      <div className="nft-grid">
        {favorites.data?.nftIds.map((id) => (
          <FavoriteItem key={id} id={id} />
        ))}
      </div>
    </>
  )
}
function FavoriteItem({ id }: { id: string }) {
  const query = useNft(id)
  if (query.isPending) return <Loading />
  if (query.isError)
    return (
      <Failure
        error={query.error}
        retry={() => {
          void query.refetch()
        }}
      />
    )
  return <NftCard nft={query.data} favorite />
}
export function ProfilePage() {
  const query = useProfile()
  const search = useSearch({ from: '/perfil' })
  const favorites = search.section === 'favoritos'
  return (
    <AccountLayout active={favorites ? 'favoritos' : 'dados'}>
      {favorites ? (
        <FavoritesList />
      ) : query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <Failure
          error={query.error}
          retry={() => {
            void query.refetch()
          }}
        />
      ) : (
        <ProfileForm key={query.data.id} profile={query.data} />
      )}
    </AccountLayout>
  )
}
