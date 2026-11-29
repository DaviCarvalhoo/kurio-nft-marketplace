# Kurio NFT Marketplace

Marketplace de NFTs do desafio frontend: React 19 + TypeScript, TanStack Router e Query, Axios, Tailwind 4 + shadcn/ui, MSW (REST e Socket.IO simulados), Playwright e Lighthouse. Layout em `design/screens` (frames do Figma).

**Demo:** https://kurio-marketplace-davi.vercel.app · **Repositório:** https://github.com/DaviCarvalhoo/kurio-nft-marketplace

## Execução

Requer Node.js **22.12+** e pnpm **10.11**. Em uma máquina com acesso ao registro npm:

```sh
corepack enable
corepack prepare pnpm@10.11.0 --activate
pnpm install
pnpm dev
```

Abra **http://127.0.0.1:5177**. A porta é fixa e exclusiva para evitar executar testes contra outro projeto local. `pnpm install` gera o service worker oficial do MSW em `public/mockServiceWorker.js` e executa o pipeline Sharp. É possível repetir com `pnpm exec msw init public --save` e `pnpm optimize:images`.

| Comando                | Objetivo                                                              |
| ---------------------- | --------------------------------------------------------------------- |
| `pnpm dev`             | Desenvolvimento com mocks por padrão                                  |
| `pnpm typecheck`       | Gerar a árvore de rotas e verificar TypeScript strict                 |
| `pnpm lint`            | ESLint flat config                                                    |
| `pnpm build`           | Typecheck e build otimizado                                           |
| `pnpm preview`         | Servir o build local                                                  |
| `pnpm test:e2e`        | Playwright Chromium em 1440 e 390 px                                  |
| `pnpm test:visual`     | Regressão visual (início, detalhe, carrinho, pagamento) e reflow 200% |
| `pnpm format`          | Prettier                                                              |
| `pnpm optimize:images` | PNG originais → WebP/AVIF em 400/800/1200 px                          |
| `pnpm lighthouse`      | Build + preview + 3 medições por página/perfil (mediana)              |

Antes dos testes: `pnpm exec playwright install chromium`. O relatório é escrito em `playwright-report/`, com traces e screenshots das falhas em `test-results/`.

## Configuração

Copie `.env.example` para `.env` se precisar alterar os padrões:

| Variável            | Padrão       | Comportamento                                                  |
| ------------------- | ------------ | -------------------------------------------------------------- |
| `VITE_ENABLE_MOCKS` | `true`       | Ativo também no build de demonstração; somente `false` desliga |
| `VITE_HTTP_TIMEOUT` | `8000`       | Timeout Axios em milissegundos                                 |
| `VITE_SOCKET_URL`   | origem atual | Servidor Socket.IO; mocks usam a mesma origem                  |

Não existe backend real nesta entrega. Sem mocks, é necessário fornecer um backend REST `/api` e Socket.IO compatível. Service workers requerem localhost ou HTTPS.

## Contas fictícias

| Usuário     | E-mail            | Senha de demonstração |
| ----------- | ----------------- | --------------------- |
| Ana Silva   | `ana@kurio.dev`   | `Kurio@123`           |
| Bruno Costa | `bruno@kurio.dev` | `Kurio@123`           |

O mock persiste somente hash SHA-256 com salt, nunca a senha em claro. Use dados fictícios também ao criar contas, perfis e carteiras. A autenticação é uma simulação local, não um serviço de segurança de produção.

Cupons: **KURIO10** aplica 10% de desconto; **GAS0** e **FRETE0** zeram a taxa de rede; **VELHO** está expirado; outros códigos são inválidos. A taxa padrão é **0.003 ETH**.

## Rotas

`/`, `/nft/nft-1`, `/carrinho`, `/checkout`, `/pedido/:orderId`, `/entrar`, `/cadastro`, `/perfil`, `/carteiras` e `/dev/mocks`. Checkout, recibo, perfil e carteiras exigem sessão. O login retorna ao endereço original. Em desktop, login e cadastro abrem em diálogo sobre o início; em mobile, usam página própria. URLs desconhecidas exibem 404.

## Cenários reproduzíveis

Selecione por `/?scenario=slow`, pelo botão flutuante **Simulação** (canto inferior esquerdo, em qualquer tela, mostra o cenário ativo), pelo painel **/dev/mocks** ou pela API abaixo. O cenário é mantido nas navegações e no refresh. O reset restaura banco, sessão, carrinho, favoritos, carteiras, pedidos, timers e latência. Ele retorna ao início.

| Cenário                        | Resultado                                                                     |
| ------------------------------ | ----------------------------------------------------------------------------- |
| `default`                      | Sucesso, latência de 100 ms, pedidos resolvidos em 1.8 s                      |
| `empty`                        | Catálogo sem resultados                                                       |
| `slow`                         | Latência de 2.5 s, skeletons visíveis                                         |
| `variable-latency`             | Alternância determinística de 1.8 s e 80 ms                                   |
| `offline`                      | Falha de conexão MSW                                                          |
| `http-500`                     | HTTP 503 transitório                                                          |
| `http-4xx`                     | HTTP 422 de validação                                                         |
| `session-expired`              | Próxima consulta autenticada expira a sessão                                  |
| `unauthorized`                 | Recursos de sessão exigem autenticação                                        |
| `signup-conflict`              | Cadastro retorna 409                                                          |
| `coupon-expired`               | Cupom informado retorna expiração                                             |
| `price-change-during-checkout` | Após cotação, altera NFT para 9.99 ETH e emite evento                         |
| `sold-out-during-checkout`     | Após cotação, esgota a primeira edição e emite evento                         |
| `order-timeout`                | Cria pedido, mas primeira resposta leva 12 s; reenvio recupera o mesmo pedido |
| `payment-declined`             | Pedido nasce pendente e termina recusado                                      |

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

## Testes (Playwright)

```sh
pnpm exec playwright install chromium
pnpm test:e2e        # fluxos E2E em chromium-desktop (1440) e chromium-mobile (390)
pnpm test:visual     # regressão visual com baselines versionadas
pnpm exec playwright show-report
```

Cada teste parte de um estado isolado (`window.__kurioMocks.reset()`), com latência, prazo dos pedidos e disparo de eventos controlados pela API de mocks. O REST passa pelos handlers MSW e o tempo real pelo `socket.io-client` real. Relatório HTML em `playwright-report/`; traces e screenshots das falhas em `test-results/`. Um worker, para resultados estáveis.

**CI:** a cada push e pull request, o GitHub Actions (`.github/workflows/ci.yml`) roda lint, typecheck, build e a suíte E2E completa em desktop e mobile, e anexa relatório e traces quando algo falha. A regressão visual fica fora do CI porque as baselines versionadas são geradas no Windows e a renderização de fontes do Linux gera diferenças de pixel sem relação com o layout.

| Roteiro do desafio                                           | Onde                                      |
| ------------------------------------------------------------ | ----------------------------------------- |
| 1. Busca, filtros, ordenação, paginação, histórico           | `foundation.spec.ts`                      |
| 2. Detalhe direto e NFT inexistente                          | `foundation.spec.ts`                      |
| 3. Cadastro, login, expiração, logout, troca de usuário      | `coverage.spec.ts`, `foundation.spec.ts`  |
| 4. Favoritos com falha e rollback                            | `recovery.spec.ts`                        |
| 5. Carrinho, quantidades, cupom, refresh e login             | `foundation.spec.ts`, `interface.spec.ts` |
| 6. Compra completa até o recibo                              | `foundation.spec.ts`                      |
| 7. Pagamento recusado, clique repetido, timeout idempotente  | `coverage.spec.ts`, `recovery.spec.ts`    |
| 8. Perfil, avatar, senha, carteiras e validações             | `interface.spec.ts`, `coverage.spec.ts`   |
| 9. Preço/estoque via Socket.IO durante o checkout            | `recovery.spec.ts`                        |
| 10. Eventos duplicados/antigos, desconexão e pedido pendente | `foundation.spec.ts`, `coverage.spec.ts`  |
| 11. Teclado, foco em diálogos, validação                     | `coverage.spec.ts`, `interface.spec.ts`   |
| 12. Skeletons em carregamento lento, falha e nova tentativa  | `coverage.spec.ts`                        |

Contra o deploy público (sem subir o Vite): `PLAYWRIGHT_BASE_URL=https://kurio-marketplace-davi.vercel.app pnpm test:e2e`.

`regressions.spec.ts` cobre casos de borda achados em revisão: falha inicial do carrinho no checkout, detalhe por slug em tempo real, edição esgotada pelo teclado, busca pendente ao sair da home, limites do cadastro, checkout sem carteira, limpar filtros de preço, sliders e histórico, foco ao fechar diálogos, desconto no recibo e explorador simulado.

Smoke de ponta a ponta com frames Socket.IO e heartbeat: `node scripts/smoke.mjs` (porta 5177).

## Reproduzindo os fluxos de falha

Com `pnpm dev` aberto, use `/dev/mocks` ou o console:

- **Pagamento recusado:** `?scenario=payment-declined`, entre e finalize a compra. O recibo não aparece e os itens continuam no carrinho.
- **Timeout com recuperação:** `?scenario=order-timeout`, confirme a compra, recarregue e use “Recuperar pedido”: volta o mesmo pedido (mesma `Idempotency-Key`).
- **Preço alterado no checkout:** abra o checkout e rode `window.__kurioMocks.emit({ type: 'nft.updated', resource: { type: 'nft', id: 'nft-1' }, payload: { priceEth: '2.75' } })`. O resumo muda e a confirmação exige aceitar os novos valores.
- **Sessão expirada:** logado, `?scenario=session-expired` e navegue para uma área privada; o login retoma a página.
- **Conexão perdida com pedido pendente:** `setOrderDelay(60000)`, confirme, `disconnectSocket()`, `advanceOrder(id, 'confirmed')`, `reconnectSocket()`: a reconciliação via REST mostra o pedido confirmado.
- **Carregamento lento e falhas HTTP:** `slow`, `variable-latency`, `offline`, `http-500`, `http-4xx`.

## Lighthouse

`pnpm lighthouse` faz o build, sobe `vite preview` com os mocks ligados e mede início e detalhe em mobile e desktop, 3 vezes cada (Chrome novo por medição), salvando HTML/JSON e a mediana em `reports/lighthouse/`.

| Página  | Perfil  | Performance | Accessibility | Best Practices | SEO |   LCP |   CLS |    TBT |
| ------- | ------- | ----------: | ------------: | -------------: | --: | ----: | ----: | -----: |
| Início  | mobile  |          94 |           100 |            100 | 100 | 2,6 s | 0,001 | 181 ms |
| Detalhe | mobile  |          96 |            99 |            100 | 100 | 2,6 s | 0,007 | 137 ms |
| Início  | desktop |         100 |           100 |            100 | 100 | 0,7 s | 0,001 |   0 ms |
| Detalhe | desktop |         100 |           100 |            100 | 100 | 0,7 s |     0 |   0 ms |

Ambiente, versões e condições em `reports/lighthouse/summary.md`. Análise em [ARCHITECTURE.md](ARCHITECTURE.md#performance).

## Deploy

Vercel: build `pnpm build`, saída `dist`, mocks ligados (`VITE_ENABLE_MOCKS=true`). O `vercel.json` reescreve as rotas para `index.html`, então acesso direto e refresh funcionam em todas as telas. O service worker do MSW (`/mockServiceWorker.js`) é servido sem cache para atualizar junto com o deploy.

## Documentação

- [ARCHITECTURE.md](ARCHITECTURE.md): contratos REST e eventos, sessão, carrinho, cache, reconciliação REST x Socket.IO, decisões de UX, limitações e performance.
- [design/DESVIOS.md](design/DESVIOS.md): diferenças em relação aos frames do Figma.
- `design/`: enunciado, prints do Figma e capturas da implementação.
