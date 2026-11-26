import type { ComponentProps } from 'react'
export function Textarea(props: ComponentProps<'textarea'>) {
  return (
    <textarea
      className="min-h-28 w-full rounded-md border border-input bg-ink px-3 py-2 text-base"
      {...props}
    />
  )
}
