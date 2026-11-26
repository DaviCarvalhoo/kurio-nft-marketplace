import { RadioGroup as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'
export const RadioGroup = Primitive.Root
export function RadioGroupItem(props: ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      className="flex size-5 items-center justify-center rounded-full border border-border-soft"
      {...props}
    >
      <Primitive.Indicator className="size-2.5 rounded-full bg-primary" />
    </Primitive.Item>
  )
}
