import { Slider as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'
export function Slider(props: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root className="relative flex h-8 w-full touch-none items-center" {...props}>
      <Primitive.Track className="relative h-1 grow rounded-full bg-border-soft">
        <Primitive.Range className="absolute h-full rounded-full bg-primary" />
      </Primitive.Track>
      {(props.value ?? props.defaultValue ?? [0]).map((_, index) => (
        <Primitive.Thumb
          key={index}
          aria-label={index === 0 ? 'Preço mínimo' : 'Preço máximo'}
          className="block size-4 rounded-full bg-primary ring-2 ring-ink"
        />
      ))}
    </Primitive.Root>
  )
}
