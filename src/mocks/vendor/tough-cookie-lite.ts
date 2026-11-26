/**
 * Substituto mínimo de `tough-cookie` usado só no build do navegador (alias em vite.config.ts).
 *
 * O MSW importa tough-cookie (+ tldts, ~220 KB) apenas para emular `request.cookies` nos
 * handlers. Esta aplicação não usa cookies: a sessão trafega por `Authorization: Bearer`.
 * Manter a lib completa custava ~60 KB gzip no caminho crítico do mobile.
 * Limitação documentada em ARCHITECTURE.md: handlers não recebem cookies emulados.
 */
type CookieIndex = Record<string, Record<string, Record<string, Cookie>>>

export class Cookie {
  key = ''
  domain: string | null = null
  path: string | null = null
  static fromJSON(): Cookie | null {
    return null
  }
  toJSON() {
    return {}
  }
}

export class MemoryCookieStore {
  idx: CookieIndex = {}
}

export class CookieJar {
  // A assinatura aceita o store só por compatibilidade com o MSW.
  constructor(...args: [MemoryCookieStore?]) {
    void args
  }
  getCookiesSync(): Cookie[] {
    return []
  }
  async setCookie(): Promise<void> {}
}
