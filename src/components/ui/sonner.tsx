import { Toaster as Sonner } from 'sonner'
export function Toaster() {
  return (
    <Sonner
      theme="dark"
      closeButton
      toastOptions={{
        style: {
          background: '#241612',
          color: '#F5F1EB',
          borderColor: '#55321F',
          fontFamily: 'Roboto Mono, monospace',
        },
      }}
    />
  )
}
