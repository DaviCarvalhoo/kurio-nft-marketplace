/// <reference types="vite/client" />
import type { KurioMocks } from './mocks/browser'
declare global {
  interface Window {
    __kurioMocks?: KurioMocks
    __kurioRealtime?: { connected: boolean; disconnect: () => void; reconnect: () => void }
  }
}
