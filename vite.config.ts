import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Ver src/mocks/vendor/tough-cookie-lite.ts (cookies não são usados pela aplicação).
      'tough-cookie': fileURLToPath(
        new URL('./src/mocks/vendor/tough-cookie-lite.ts', import.meta.url),
      ),
    },
  },
  server: { port: 5177, strictPort: true },
  build: { target: 'es2022' },
})
