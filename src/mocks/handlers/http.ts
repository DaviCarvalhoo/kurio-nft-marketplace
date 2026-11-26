import { delay, HttpResponse, type JsonBodyType } from 'msw'
import { MockError, fail } from '../db/errors'
import { scenarios } from '../scenarios'

export function endpoint<T extends JsonBodyType>(
  action: (
    request: Request,
    params: Record<string, string | readonly string[] | undefined>,
  ) => T | Response | Promise<T | Response>,
  status = 200,
) {
  return async ({
    request,
    params,
  }: {
    request: Request
    params: Record<string, string | readonly string[] | undefined>
  }) => {
    try {
      const scenario = scenarios.get()
      await delay(scenarios.delay())
      if (scenario === 'offline') return HttpResponse.error()
      if (scenario === 'http-500')
        fail(503, 'TRANSIENT', 'Serviço temporariamente indisponível. Tente novamente.')
      if (scenario === 'http-4xx')
        fail(422, 'VALIDATION', 'Não foi possível validar esta operação.')
      const result = await action(request, params)
      return result instanceof Response ? result : HttpResponse.json(result, { status })
    } catch (error) {
      if (error instanceof MockError)
        return HttpResponse.json(error.detail, { status: error.status })
      if (error instanceof SyntaxError)
        return HttpResponse.json({ code: 'VALIDATION', message: 'JSON inválido.' }, { status: 400 })
      console.error('[Kurio mocks]', error)
      return HttpResponse.json(
        { code: 'TRANSIENT', message: 'Erro inesperado na simulação.' },
        { status: 500 },
      )
    }
  }
}
