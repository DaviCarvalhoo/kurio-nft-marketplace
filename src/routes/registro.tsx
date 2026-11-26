import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
// Endereço alternativo: leva para /cadastro preservando o destino depois da autenticação.
const searchSchema = z.object({ redirect: z.string().optional() })
export const Route = createFileRoute('/registro')({
  validateSearch: (search) => searchSchema.parse(search),
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/cadastro', search, replace: true })
  },
})
