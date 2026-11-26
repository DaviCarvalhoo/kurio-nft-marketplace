import { useState, useSyncExternalStore, type FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { loginSchema, signupSchema, catalogSearchSchema } from '@/contracts'
import { useLogin, useSignup } from '../hooks'
import { HomePage } from '@/features/catalog/components/home-page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Failure } from '@/components/layout/feedback'

function safeRedirect(value?: string) {
  return value?.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\') &&
    !/^\/(entrar|cadastro)(\?|$)/.test(value)
    ? value
    : '/'
}
const media = () => window.matchMedia('(min-width: 1024px)')
const subscribe = (notify: () => void) => {
  const query = media()
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}
function AuthForm({ signup, destination }: { signup: boolean; destination?: string }) {
  const login = useLogin()
  const register = useSignup()
  const navigate = useNavigate()
  const [errors, setErrors] = useState<string[]>([])
  const pending = login.isPending || register.isPending
  const complete = () => {
    void navigate({ to: safeRedirect(destination) })
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget))
    const result = (signup ? signupSchema : loginSchema).safeParse(form)
    if (!result.success) {
      setErrors(result.error.issues.map((issue) => issue.message))
      return
    }
    setErrors([])
    if (signup) register.mutate(signupSchema.parse(form), { onSuccess: complete })
    else login.mutate(loginSchema.parse(form), { onSuccess: complete })
  }
  return (
    <form onSubmit={submit} className="stack" aria-describedby="auth-feedback">
      {signup && (
        <div className="field">
          <Label htmlFor="auth-name">Nome completo</Label>
          <Input id="auth-name" name="name" autoComplete="name" required minLength={2} />
        </div>
      )}
      <div className="field">
        <Label htmlFor="auth-email">E-mail</Label>
        <Input id="auth-email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <Label htmlFor="auth-password">Senha</Label>
        <Input
          id="auth-password"
          name="password"
          type="password"
          autoComplete={signup ? 'new-password' : 'current-password'}
          required
          minLength={signup ? 8 : 1}
          maxLength={128}
          aria-describedby={signup ? 'password-help auth-feedback' : 'auth-feedback'}
        />
        {signup && (
          <p id="password-help" className="text-xs text-text-secondary">
            Pelo menos 8 caracteres, com maiúscula, minúscula, número e símbolo.
          </p>
        )}
      </div>
      <div id="auth-feedback" aria-live="polite">
        {errors.map((error) => (
          <p className="form-error" key={error}>
            {error}
          </p>
        ))}
        {(login.isError || register.isError) && <Failure error={login.error ?? register.error} />}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? 'Aguarde…' : signup ? 'Criar conta' : 'Entrar'}
      </Button>
      <p className="text-sm">
        {signup ? 'Já tem conta?' : 'Ainda não tem conta?'}{' '}
        <Link
          to={signup ? '/entrar' : '/cadastro'}
          search={{ redirect: destination }}
          className="text-text-accent"
        >
          {signup ? 'Entrar' : 'Cadastre-se'}
        </Link>
      </p>
    </form>
  )
}
export function AuthPage({
  signup = false,
  destination,
}: {
  signup?: boolean
  destination?: string
}) {
  const desktop = useSyncExternalStore(
    subscribe,
    () => media().matches,
    () => false,
  )
  const navigate = useNavigate()
  const title = signup ? 'Crie sua conta' : 'Entre na Kurio'
  const description = signup
    ? 'Comece sua coleção de arte digital.'
    : 'Acesse sua conta para continuar sua coleção.'
  if (desktop)
    return (
      <>
        <div inert aria-hidden="true">
          <HomePage search={catalogSearchSchema.parse({})} />
        </div>
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) void navigate({ to: '/' })
          }}
        >
          <DialogContent>
            <DialogTitle className="mb-3 text-2xl font-bold">{title}</DialogTitle>
            <DialogDescription className="mb-6 text-text-secondary">
              {description}
            </DialogDescription>
            <AuthForm signup={signup} destination={destination} />
          </DialogContent>
        </Dialog>
      </>
    )
  return (
    <div className="mx-auto max-w-md">
      <h1>{title}</h1>
      <p className="mb-8 text-text-secondary">{description}</p>
      <AuthForm signup={signup} destination={destination} />
    </div>
  )
}
