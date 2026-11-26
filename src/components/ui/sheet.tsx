import type { ComponentProps } from 'react'
import { DialogContent } from './dialog'
import { cn } from '@/lib/utils'
export {
  Dialog as Sheet,
  DialogTrigger as SheetTrigger,
  DialogClose as SheetClose,
  DialogTitle as SheetTitle,
  DialogDescription as SheetDescription,
} from './dialog'
export function SheetContent({ className, ...props }: ComponentProps<typeof DialogContent>) {
  return (
    <DialogContent
      className={cn(
        'top-0 right-0 left-auto h-dvh max-h-dvh w-[min(90vw,400px)] translate-x-0 translate-y-0 rounded-none',
        className,
      )}
      {...props}
    />
  )
}
