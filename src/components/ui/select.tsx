import { Select as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
export const Select = Primitive.Root
export const SelectValue = Primitive.Value
export function SelectTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger
      className={cn(
        'flex min-h-11 w-full items-center justify-between gap-3 rounded-md border border-input bg-ink px-3 text-sm',
        className,
      )}
      {...props}
    >
      {children}
      <Primitive.Icon>
        <ChevronDown size={16} />
      </Primitive.Icon>
    </Primitive.Trigger>
  )
}
export function SelectContent({ children, ...props }: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        position="popper"
        className="z-60 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-y-auto rounded-md border border-border-soft bg-card p-1 shadow-lg"
        {...props}
      >
        <Primitive.Viewport>{children}</Primitive.Viewport>
      </Primitive.Content>
    </Primitive.Portal>
  )
}
export function SelectItem({
  className,
  children,
  ...props
}: ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      className={cn(
        'relative cursor-pointer rounded-sm py-2 pr-8 pl-3 outline-none data-highlighted:bg-accent',
        className,
      )}
      {...props}
    >
      <Primitive.ItemText>{children}</Primitive.ItemText>
      <Primitive.ItemIndicator className="absolute right-2">
        <Check size={14} />
      </Primitive.ItemIndicator>
    </Primitive.Item>
  )
}
