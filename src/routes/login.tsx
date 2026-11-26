import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
// Endereço alternativo: leva para /entrar preservando o destino depois da autenticação.
const searchSchema = z.object({ redirect: z.string().optional() })
export const Route = createFileRoute('/login')({
  validateSearch: (search) => searchSchema.parse(search),
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/entrar', search, replace: true })
  },
})
