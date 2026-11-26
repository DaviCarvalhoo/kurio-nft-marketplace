import { Tabs as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
export const Tabs = Primitive.Root
export const TabsContent = Primitive.Content
export function TabsList({ className, ...props }: ComponentProps<typeof Primitive.List>) {
  return <Primitive.List className={cn('flex flex-wrap gap-4 border-b', className)} {...props} />
}
export function TabsTrigger({ className, ...props }: ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger
      className={cn(
        'border-b-2 border-transparent py-2 text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-text-accent',
        className,
      )}
      {...props}
    />
  )
}
