import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'w-full min-w-0 rounded-md border border-input bg-ink px-3 py-2.5 text-base text-foreground placeholder:text-secondary disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
