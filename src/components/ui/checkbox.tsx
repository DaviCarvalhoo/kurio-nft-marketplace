import { Checkbox as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
export function Checkbox({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root
      className={cn(
        'flex size-5 shrink-0 items-center justify-center rounded-sm border border-border-soft data-[state=checked]:bg-primary data-[state=checked]:text-ink',
        className,
      )}
      {...props}
    >
      <Primitive.Indicator>
        <Check size={14} />
      </Primitive.Indicator>
    </Primitive.Root>
  )
}
