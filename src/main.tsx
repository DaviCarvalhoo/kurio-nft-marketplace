import './styles.css'

async function bootstrap() {
  if (import.meta.env.VITE_ENABLE_MOCKS !== 'false') {
    const { startMocks } = await import('./mocks/browser')
    await startMocks()
  }
  // Load socket.io-client only AFTER MSW patches the WebSocket constructor.
  await import('./app')
}
bootstrap().catch((error: unknown) => {
  console.error(error)
  const message = document.createElement('p')
  message.setAttribute('role', 'alert')
  message.textContent =
    'Não foi possível iniciar a Kurio. Verifique o service worker e recarregue a página.'
  document.getElementById('root')?.replaceChildren(message)
})
