// Keep the socket transport out of the first render. The generation guard
// prevents a late import from reconnecting an identity after logout/unmount.
let client: typeof import('./client') | undefined
let generation = 0

export function connectRealtime(userId: string | null, token: string | null) {
  const current = ++generation
  void import('./client')
    .then((module) => {
      if (current !== generation) return
      client = module
      module.connectRealtime(userId, token)
    })
    .catch(() => {
      if (current !== generation) return
      window.dispatchEvent(
        new CustomEvent('kurio:notice', {
          detail:
            'Não foi possível conectar às atualizações em tempo real. Recarregue a página para tentar novamente.',
        }),
      )
    })
}

export function disconnectRealtime() {
  generation++
  client?.disconnectRealtime()
}
