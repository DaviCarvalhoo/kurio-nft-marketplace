import { useSyncExternalStore } from 'react'
import { Toaster as Sonner } from 'sonner'

// No celular os avisos descem do topo: embaixo ficam a barra de navegação e os botões de ação.
const mobile = () => window.matchMedia('(max-width: 767px)')
const subscribe = (notify: () => void) => {
  const query = mobile()
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}

export function Toaster() {
  const isMobile = useSyncExternalStore(
    subscribe,
    () => mobile().matches,
    () => false,
  )
  return (
    <Sonner
      theme="dark"
      closeButton
      position={isMobile ? 'top-center' : 'bottom-right'}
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
