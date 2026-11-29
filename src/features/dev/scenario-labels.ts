import type { Scenario } from '@/mocks/scenarios'

export const scenarioLabels: Record<Scenario, { label: string; description: string }> = {
  default: { label: 'Padrão', description: 'Tudo funciona, latência de 100 ms.' },
  empty: { label: 'Catálogo vazio', description: 'A busca não retorna NFTs.' },
  slow: { label: 'Rede lenta', description: 'Respostas em 2,5 s para ver os skeletons.' },
  'variable-latency': {
    label: 'Latência variável',
    description: 'Alterna respostas de 1,8 s e 80 ms.',
  },
  offline: { label: 'Sem conexão', description: 'Toda requisição falha por rede.' },
  'http-500': { label: 'Erro do servidor', description: 'API responde 503 transitório.' },
  'http-4xx': { label: 'Erro de validação', description: 'API responde 422.' },
  'session-expired': {
    label: 'Sessão expirada',
    description: 'A próxima consulta autenticada expira a sessão.',
  },
  unauthorized: { label: 'Não autorizado', description: 'Recursos da conta exigem login.' },
  'signup-conflict': { label: 'E-mail já cadastrado', description: 'O cadastro retorna 409.' },
  'coupon-expired': { label: 'Cupom expirado', description: 'Qualquer cupom retorna expirado.' },
  'price-change-during-checkout': {
    label: 'Preço muda no pagamento',
    description: 'Depois da cotação, o NFT passa a 9,99 ETH.',
  },
  'sold-out-during-checkout': {
    label: 'Esgota no pagamento',
    description: 'Depois da cotação, a primeira edição esgota.',
  },
  'order-timeout': {
    label: 'Pedido demora',
    description: 'A criação leva 12 s; reenviar recupera o mesmo pedido.',
  },
  'payment-declined': {
    label: 'Pagamento recusado',
    description: 'O pedido nasce pendente e termina recusado.',
  },
}
