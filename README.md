# Kurio NFT Marketplace

Fundação do desafio frontend, implementada a partir de `design/FASE1.md`. A interface desta fase é funcional e usa os tokens fornecidos; a reprodução final dos frames pertence à Fase 2.

## Execução

Requer Node.js **22.12+** e pnpm **10.11**. Em uma máquina com acesso ao registro npm:

```sh
corepack enable
corepack prepare pnpm@10.11.0 --activate
pnpm install
pnpm dev
```

Abra **http://127.0.0.1:5177**. A porta é fixa e exclusiva para evitar executar testes contra outro projeto local. `pnpm install` gera o service worker oficial do MSW em `public/mockServiceWorker.js` e executa o pipeline Sharp. É possível repetir com `pnpm exec msw init public --save` e `pnpm optimize:images`.

| Comando | Objetivo |
| --- | --- |
| `pnpm dev` | Desenvolvimento com mocks por padrão |
| `pnpm typecheck` | Gerar a árvore de rotas e verificar TypeScript strict |
| `pnpm lint` | ESLint flat config |
| `pnpm build` | Typecheck e build otimizado |
| `pnpm preview` | Servir o build local |
| `pnpm test:e2e` | Playwright Chromium em 1440 e 390 px |
| `pnpm test:visual` | Verificação inicial de overflow; baselines finais na Fase 2 |
| `pnpm format` | Prettier |
| `pnpm optimize:images` | PNG originais → WebP/AVIF em 400/800/1200 px |
| `pnpm lighthouse` | Placeholder explícito da Fase 1; não realiza auditoria |

Antes dos testes: `pnpm exec playwright install chromium`. O relatório é escrito em `playwright-report/`, com traces e screenshots das falhas em `test-results/`.

## Configuração

Copie `.env.example` para `.env` se precisar alterar os padrões:

| Variável | Padrão | Comportamento |
| --- | --- | --- |
| `VITE_ENABLE_MOCKS` | `true` | Ativo também no build de demonstração; somente `false` desliga |
| `VITE_HTTP_TIMEOUT` | `8000` | Timeout Axios em milissegundos |
| `VITE_SOCKET_URL` | origem atual | Servidor Socket.IO; mocks usam a mesma origem |

Não existe backend real nesta entrega. Sem mocks, é necessário fornecer um backend REST `/api` e Socket.IO compatível. Service workers requerem localhost ou HTTPS.

## Contas fictícias

| Usuário | E-mail | Senha de demonstração |
| --- | --- | --- |
| Ana Silva | `ana@kurio.dev` | `Kurio@123` |
| Bruno Costa | `bruno@kurio.dev` | `Kurio@123` |

O mock persiste somente hash SHA-256 com salt, nunca a senha em claro. Use dados fictícios também ao criar contas, perfis e carteiras. A autenticação é uma simulação local, não um serviço de segurança de produção.

Cupons: **KURIO10** aplica 10% de desconto; **GAS0** e **FRETE0** zeram a taxa de rede; **VELHO** está expirado; outros códigos são inválidos. A taxa padrão é **0.003 ETH**.

## Rotas

`/`, `/nft/nft-1`, `/carrinho`, `/checkout`, `/pedido/:orderId`, `/entrar`, `/cadastro`, `/perfil`, `/carteiras` e `/dev/mocks`. Checkout, recibo, perfil e carteiras exigem sessão. O login retorna ao endereço original. Em desktop, login e cadastro abrem em diálogo sobre o início; em mobile, usam página própria. URLs desconhecidas exibem 404.

## Cenários reproduzíveis

Selecione por `/?scenario=slow`, pelo painel **/dev/mocks** ou pela API abaixo. O cenário é mantido nas navegações e no refresh. O reset restaura banco, sessão, carrinho, favoritos, carteiras, pedidos, timers e latência. Ele retorna ao início.

| Cenário | Resultado |
| --- | --- |
| `default` | Sucesso, latência de 100 ms, pedidos resolvidos em 1.8 s |
| `empty` | Catálogo sem resultados |
| `slow` | Latência de 2.5 s, skeletons visíveis |
| `variable-latency` | Alternância determinística de 1.8 s e 80 ms |
| `offline` | Falha de conexão MSW |
| `http-500` | HTTP 503 transitório |
| `http-4xx` | HTTP 422 de validação |
| `session-expired` | Próxima consulta autenticada expira a sessão |
| `unauthorized` | Recursos de sessão exigem autenticação |
| `signup-conflict` | Cadastro retorna 409 |
| `coupon-expired` | Cupom informado retorna expiração |
| `price-change-during-checkout` | Após cotação, altera NFT para 9.99 ETH e emite evento |
| `sold-out-during-checkout` | Após cotação, esgota a primeira edição e emite evento |
| `order-timeout` | Cria pedido, mas primeira resposta leva 12 s; reenvio recupera o mesmo pedido |
| `payment-declined` | Pedido nasce pendente e termina recusado |

Para cenários de sessão, volte a `default` no painel antes de entrar novamente. Para repetir alterações automáticas de checkout, selecione novamente o cenário ou restaure os dados.

API disponível somente quando os mocks estão ativos:

```js
window.__kurioMocks.setScenario('default')
await window.__kurioMocks.reset()
window.__kurioMocks.setLatency(2500) // null restaura a latência do cenário
window.__kurioMocks.setOrderDelay(30000) // antes de criar o pedido
window.__kurioMocks.emit({
  type: 'nft.updated',
  eventId: 'demo-price-1', // opcional; repetir retransmite a mesma identidade
  resource: { type: 'nft', id: 'nft-1' },
  payload: { priceEth: '2.75', available: 8 },
})
window.__kurioMocks.advanceOrder('ID_DO_PEDIDO', 'confirmed') // ou declined
window.__kurioMocks.disconnectSocket()
window.__kurioMocks.reconnectSocket()
```

Eventos podem incluir `version` para exercitar pacotes antigos. A API de controle altera o banco do mock e publica no transporte; não chama setters ou o cache do cliente. É possível avançar pedidos enquanto o socket está desconectado e recuperar o resultado via REST após reconexão/refresh.

## Estado desta entrega e verificações

Consulte [ARCHITECTURE.md](ARCHITECTURE.md) para contratos, cache, sessão e limitações. Consulte [docs/VERIFICATION.md](docs/VERIFICATION.md) para a evidência exata da sessão de implementação.

**A validação executável está pendente:** o ambiente desta sessão não disponibilizou Node/pnpm e recusou conexões ao registro npm. Assim, não foi possível instalar dependências, gerar `pnpm-lock.yaml` e o worker oficial, executar Sharp, typecheck, lint, build, Playwright ou iniciar o dev server deste projeto. Os scripts e testes foram escritos, mas não são apresentados como aprovados. Os assets otimizados entregues foram produzidos com ferramentas locais alternativas; o pipeline oficial usa Sharp.

Depois de instalar em ambiente habilitado, execute os comandos acima, versione o lockfile e o worker gerados e corrija quaisquer problemas encontrados antes de considerar a fase validada. Deploy, fidelidade visual final, baselines definitivas e auditorias Lighthouse pertencem às próximas etapas do desafio.

O commit final solicitado foi tentado com a mensagem `Fase 1: fundação`, sem coautoria, mas o sandbox recusou a criação de `.git/index.lock`. Os arquivos permanecem no diretório de trabalho; nenhum commit foi criado. `design/FASE2.md`, já não versionado no início, foi preservado.
