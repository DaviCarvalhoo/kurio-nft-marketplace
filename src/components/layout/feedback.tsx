import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessage } from '@/lib/http'
export function Loading({ cards = 1 }: { cards?: number }) {
  return (
    <div
      role="status"
      aria-label="Carregando"
      className={
        cards === 9 ? 'nft-grid loading-catalog' : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3'
      }
    >
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className={cards === 9 ? 'nft-card' : 'stack'}>
          <Skeleton className={cards === 9 ? 'nft-art w-full' : 'aspect-square w-full'} />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  )
}
export function Failure({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div role="alert" className="stack py-6">
      <p className="form-error">{errorMessage(error)}</p>
      {retry && (
        <Button variant="outline" onClick={retry}>
          Tentar novamente
        </Button>
      )}
    </div>
  )
}
export function PageTitle({ children }: { children: ReactNode }) {
  return <h1>{children}</h1>
}
