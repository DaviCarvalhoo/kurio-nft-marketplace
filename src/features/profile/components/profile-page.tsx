import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useProfile, useUpdateProfile, useChangePassword } from '../hooks'
import { passwordChangeSchema, profileUpdateSchema, type Profile } from '@/contracts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Failure, Loading } from '@/components/layout/feedback'

function ProfileForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile()
  const password = useChangePassword()
  const [avatar, setAvatar] = useState(profile.avatar)
  const [validation, setValidation] = useState('')
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const body = { ...Object.fromEntries(new FormData(event.currentTarget)), avatar }
    const result = profileUpdateSchema.safeParse(body)
    if (!result.success) {
      setValidation(result.error.issues.map((issue) => issue.message).join(' '))
      return
    }
    setValidation('')
    update.mutate(result.data, { onSuccess: () => toast.success('Perfil atualizado.') })
  }
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <form className="stack" onSubmit={submit} aria-describedby="profile-feedback">
        <h2>Dados do colecionador</h2>
        {avatar && (
          <img
            src={avatar}
            alt="Seu avatar"
            width={96}
            height={96}
            className="size-24 rounded-full object-cover"
          />
        )}
        <div className="field">
          <Label htmlFor="avatar">Avatar (PNG, JPEG ou WebP, até 1 MB)</Label>
          <Input
            id="avatar"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (!file) return
              if (
                file.size > 1_000_000 ||
                !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
              ) {
                setValidation('Escolha uma imagem de até 1 MB nos formatos PNG, JPEG ou WebP.')
                return
              }
              const reader = new FileReader()
              reader.onload = () => {
                setAvatar(String(reader.result))
                setValidation('')
              }
              reader.readAsDataURL(file)
            }}
          />
        </div>
        <div className="field">
          <Label htmlFor="profile-name">Nome</Label>
          <Input
            id="profile-name"
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
            defaultValue={profile.name}
          />
        </div>
        <div className="field">
          <Label htmlFor="profile-email">E-mail</Label>
          <Input
            id="profile-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={profile.email}
          />
        </div>
        <div className="field">
          <Label htmlFor="bio">Sobre você</Label>
          <Textarea id="bio" name="bio" maxLength={500} defaultValue={profile.bio} />
        </div>
        <div id="profile-feedback" aria-live="polite">
          {validation && <p className="form-error">{validation}</p>}
          {update.isError && <Failure error={update.error} />}
        </div>
        <Button type="submit" disabled={update.isPending}>
          Salvar perfil
        </Button>
      </form>
      <form
        className="stack content-start"
        aria-describedby="password-feedback"
        onSubmit={(event) => {
          event.preventDefault()
          const result = passwordChangeSchema.safeParse(
            Object.fromEntries(new FormData(event.currentTarget)),
          )
          if (!result.success) {
            setValidation(result.error.issues.map((issue) => issue.message).join(' '))
            return
          }
          const form = event.currentTarget
          password.mutate(result.data, {
            onSuccess: () => {
              form.reset()
              toast.success('Senha alterada.')
            },
          })
        }}
      >
        <h2>Alterar senha</h2>
        <div className="field">
          <Label htmlFor="current-password">Senha atual</Label>
          <Input
            id="current-password"
            type="password"
            name="currentPassword"
            required
            autoComplete="current-password"
          />
        </div>
        <div className="field">
          <Label htmlFor="new-password">Nova senha</Label>
          <Input
            id="new-password"
            type="password"
            name="newPassword"
            minLength={8}
            maxLength={128}
            required
            autoComplete="new-password"
          />
        </div>
        <p className="text-xs text-text-secondary">Use maiúscula, minúscula, número e símbolo.</p>
        <div id="password-feedback" aria-live="polite">
          {password.isError && <Failure error={password.error} />}
        </div>
        <Button type="submit" disabled={password.isPending}>
          Alterar senha
        </Button>
      </form>
    </div>
  )
}
export function ProfilePage() {
  const query = useProfile()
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
  return (
    <>
      <h1>Meu perfil</h1>
      <ProfileForm key={query.data.id} profile={query.data} />
    </>
  )
}
