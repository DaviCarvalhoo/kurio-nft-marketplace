import { useSyncExternalStore } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { loginSchema, signupSchema, catalogSearchSchema } from '@/contracts'
import { useLogin, useSignup } from '../hooks'
import { HomePage } from '@/features/catalog/components/home-page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { PasswordInput } from '@/components/layout/market'
import { unavailableNotice } from '@/lib/notices'
import { applyFieldErrors, errorMessage } from '@/lib/http'
import googleIcon from '@/assets/google.svg'

function safeRedirect(value?: string) {
  return value?.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\') &&
    !/^\/(entrar|cadastro)(\?|$)/.test(value)
    ? value
    : '/'
}
// Fechar o login volta para onde o visitante estava; uma área privada mandaria de volta ao login.
function closeTarget(value?: string) {
  const target = safeRedirect(value)
  return /^\/(checkout|perfil|carteiras|pedido)(\/|\?|$)/.test(target) ? '/' : target
}
const media = () => window.matchMedia('(min-width: 768px)')
const subscribe = (notify: () => void) => {
  const query = media()
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}
function AuthForm({ signup, destination }: { signup: boolean; destination?: string }) {
  const login = useLogin()
  const register = useSignup()
  const navigate = useNavigate()
  const schema = z
    .object({
      name: z.string().trim().optional(),
      email: z.email('Informe um e-mail válido'),
      password: z.string().min(1, 'Informe a senha'),
      confirmPassword: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      if (signup) {
        const result = signupSchema.safeParse({ ...data, username: data.name })
        if (!result.success)
          result.error.issues.forEach((issue) =>
            ctx.addIssue({
              code: 'custom',
              path: issue.path[0] === 'username' ? ['name'] : issue.path,
              message: issue.message,
            }),
          )
        if (data.password !== data.confirmPassword)
          ctx.addIssue({
            code: 'custom',
            path: ['confirmPassword'],
            message: 'As senhas não coincidem.',
          })
      }
    })
  const {
    register: field,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const onError = (error: unknown) => applyFieldErrors(error, setError, { username: 'name' })
  const pending = login.isPending || register.isPending
  return (
    <>
      <form
        noValidate
        onSubmit={handleSubmit((data) => {
          const complete = () => {
            void navigate({ to: safeRedirect(destination) })
          }
          if (signup)
            register.mutate(
              { ...data, name: data.name ?? '', username: data.name },
              {
                onSuccess: complete,
                onError,
              },
            )
          else login.mutate(loginSchema.parse(data), { onSuccess: complete, onError })
        })}
        className="auth-form"
      >
        {signup && (
          <div className="field">
            <label className="sr-only" htmlFor="auth-name">
              Nome de usuário
            </label>
            <Input
              id="auth-name"
              placeholder="Nome de usuário"
              autoComplete="username"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'auth-name-error' : undefined}
              {...field('name')}
            />
            {errors.name && (
              <p className="form-error" id="auth-name-error">
                {errors.name.message}
              </p>
            )}
          </div>
        )}
        <div className="field">
          <label className="sr-only" htmlFor="auth-email">
            E-mail
          </label>
          <Input
            id="auth-email"
            placeholder={signup ? 'Digite seu e-mail' : 'contato@email.com'}
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'auth-email-error' : undefined}
            {...field('email')}
          />
          {errors.email && (
            <p className="form-error" id="auth-email-error">
              {errors.email.message}
            </p>
          )}
        </div>
        <div className="field">
          <label className="sr-only" htmlFor="auth-password">
            Senha
          </label>
          <PasswordInput
            id="auth-password"
            placeholder={signup ? 'Senha' : '***********'}
            autoComplete={signup ? 'new-password' : 'current-password'}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'auth-password-error' : undefined}
            {...field('password')}
          />
          {errors.password && (
            <p className="form-error" id="auth-password-error">
              {errors.password.message}
            </p>
          )}
        </div>
        {signup && (
          <div className="field">
            <label className="sr-only" htmlFor="auth-confirm">
              Confirmar senha
            </label>
            <PasswordInput
              id="auth-confirm"
              placeholder="Confirmar senha"
              autoComplete="new-password"
              aria-invalid={!!errors.confirmPassword}
              aria-describedby={errors.confirmPassword ? 'auth-confirm-error' : undefined}
              {...field('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="form-error" id="auth-confirm-error">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
        )}
        {!signup && (
          <button type="button" className="forgot-password" onClick={unavailableNotice}>
            Esqueceu a senha?
          </button>
        )}
        {(login.isError || register.isError) && (
          <p role="alert" className="form-error">
            {errorMessage(login.error ?? register.error)}
          </p>
        )}
        <Button
          className="auth-submit"
          type="submit"
          disabled={pending}
          aria-label={signup ? 'Criar conta' : 'Entrar'}
        >
          {pending ? (
            'Aguarde…'
          ) : signup ? (
            <>
              <span className="desktop-copy">Criar conta</span>
              <span className="mobile-copy">Criar perfil</span>
            </>
          ) : (
            'Entrar'
          )}
        </Button>
      </form>
      <div className="auth-divider">Ou continue com</div>
      <div className="social-auth">
        <button title="Indisponível na demonstração" onClick={unavailableNotice}>
          <img src={googleIcon} alt="" width={20} height={20} aria-hidden="true" />
          Continuar com Google
        </button>
        <button title="Indisponível na demonstração" onClick={unavailableNotice}>
          <b className="facebook-symbol">f</b>Continuar com Facebook
        </button>
      </div>
      <p className="auth-switch">
        {signup ? 'Já tem uma conta? ' : 'Novo na Kurio? '}
        <Link to={signup ? '/entrar' : '/cadastro'} search={{ redirect: destination }}>
          {signup ? 'Entre' : 'Crie uma conta'}
        </Link>
      </p>
    </>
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
  const title = (
    <>
      <Link className={!signup ? 'active' : ''} to="/entrar" search={{ redirect: destination }}>
        Entrar
      </Link>
      <span> | </span>
      <Link className={signup ? 'active' : ''} to="/cadastro" search={{ redirect: destination }}>
        Criar conta
      </Link>
    </>
  )
  if (desktop)
    return (
      <>
        <div inert aria-hidden="true">
          <HomePage search={catalogSearchSchema.parse({})} />
        </div>
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) void navigate({ to: closeTarget(destination) })
          }}
        >
          <DialogContent
            className={'auth-dialog md:translate-y-0 ' + (signup ? 'signup-dialog' : '')}
          >
            <DialogTitle className="auth-tabs">{title}</DialogTitle>
            <DialogDescription>
              {signup
                ? 'Crie seu perfil de colecionador e conecte uma carteira quando quiser.'
                : 'Entre para gerenciar sua carteira, coleção e perfil de criador.'}
            </DialogDescription>
            <AuthForm signup={signup} destination={destination} />
          </DialogContent>
        </Dialog>
      </>
    )
  return (
    <div className={'auth-mobile ' + (signup ? 'signup-mobile' : '')}>
      {
        <Link className="auth-wordmark" to="/">
          KURIO
        </Link>
      }
      <h1>{signup ? 'Criar perfil de colecionador' : 'Entrar'}</h1>
      <AuthForm signup={signup} destination={destination} />
    </div>
  )
}
