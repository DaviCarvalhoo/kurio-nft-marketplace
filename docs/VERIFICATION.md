# Evidência de execução — 26/11/2026

## Fase 2A

Executada no checkout existente, sem instalação de dependências, alteração visual ou commit. Ferramentas locais: Node 22.16.0, TypeScript 5.9.3, Vite 8.4.0, Playwright 1.65.1, MSW 2.15.0 e `@mswjs/socket.io-binding` 0.2.0.

| Verificação                          | Resultado                                                                                                                                                                  |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Router CLI generate + `tsc --noEmit` | Aprovados, zero erros de tipos                                                                                                                                             |
| ESLint com `--max-warnings=0`        | Aprovado, zero erros e warnings                                                                                                                                            |
| `vite build`                         | Aprovado, mocks incluídos no build                                                                                                                                         |
| Suíte Playwright completa            | **20/20 aprovados**, um worker; Chromium desktop 1440 e mobile 390                                                                                                         |
| Smoke `default`                      | Catálogo MSW, busca/filtros e URL, detalhe, carrinho após refresh, login e compra confirmada automaticamente por `order.updated`                                           |
| Smoke `payment-declined`             | Recusa automática por `order.updated`; item mantido no carrinho                                                                                                            |
| Smoke `order-timeout`                | Timeout Axios real de 8 s, confirmação recebida enquanto o POST aguarda, refresh e recuperação do mesmo pedido/chave, sem duplicação                                       |
| Transporte                           | Frames Engine.IO `0`, Socket.IO `40` e `42["order.updated",...]` capturados no navegador; confirmação/recusa normais verificadas antes de qualquer GET terminal de polling |
| Heartbeat                            | Conexão ociosa por 31 s sem fechamento; teste falhou antes da correção e passou com os pings a cada 25 s                                                                   |
| Console do smoke                     | Zero erros de console e zero exceções de página nos três cenários                                                                                                          |
| Revisão independente de leitura      | Nenhum defeito Critical/Important/Minor nas alterações funcionais                                                                                                          |

Comandos do sandbox (PowerShell):

```powershell
.tools/node.exe node_modules/@tanstack/router-cli/bin/tsr.cjs generate
.tools/node.exe node_modules/typescript/bin/tsc --noEmit
.tools/node.exe node_modules/eslint/bin/eslint.js . --max-warnings=0
.tools/node.exe node_modules/vite/bin/vite.js build

$env:PLAYWRIGHT_BROWSERS_PATH=(Resolve-Path '.tools/ms-playwright').Path
$env:PLAYWRIGHT_VITE_COMMAND='.tools\node.exe node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5177'
.tools/node.exe node_modules/@playwright/test/cli.js test

$env:SMOKE_PORT='5177'
.tools/node.exe scripts/smoke.mjs
```

Relatório da suíte: `playwright-report/index.html`. Resultado e frames do smoke: `test-results/smoke/results.json` e `test-results/smoke/*-wire.json`; logs de cada Vite no mesmo diretório. O smoke escreve trace em caso de falha. Rode a suíte antes do smoke para preservar esses arquivos, pois Playwright limpa `test-results` ao iniciar.

O smoke inicia e fecha um Vite e um Chromium por cenário, em sequência, inclusive em falhas. A suíte usa somente um worker. O encerramento da árvore de processos pelo Playwright ficou bloqueado neste Windows: após os 20 testes terminarem e o Chromium fechar, o PID do Vite iniciado pela própria execução foi encerrado explicitamente, permitindo ao CLI finalizar com código 0.

Desvio de ambiente: o comando solicitado na porta 5173 retorna `EACCES`; o mesmo erro foi reproduzido com um listener TCP mínimo. Os testes reais usaram 5177, já configurada no projeto. O smoke conserva 5173 como padrão e aceita `SMOKE_PORT`.

As falhas iniciais foram corrigidas nas causas: parâmetros da home obrigatórios na tipagem, inferência de cotação, union de carrinho, API/matching incorretos do binding, heartbeat ausente e limpeza prematura da tentativa de pedido. Os testes antigos receberam esperas pela conclusão das mutations, seletor de NFT específico e configuração de atraso após a navegação; a primeira rodada teve 10 falhas, a seguinte isolou duas ocorrências do atraso perdido na navegação, e a rodada final passou integralmente.

O Router CLI ainda emite um aviso de dependência circular; o build avisa sobre chunk maior que 500 kB. Ambos terminam com código 0. Fidelidade visual, baselines definitivas, Lighthouse e deploy continuam fora desta fase.

## Histórico da Fase 1

O registro abaixo descreve o ambiente anterior à liberação da toolchain e é preservado como histórico; as pendências de compilação e execução foram substituídas pela evidência da Fase 2A acima.

Ambiente: Windows/PowerShell, sandbox de escrita restrito ao repositório, sem aprovação/escalonamento. Nenhuma verificação abaixo é inferida como aprovada a partir de código escrito.

| Verificação                                                 | Resultado observado                                                                                                                                 |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Leitura DESAFIO, BRIEF e FASE1                              | Realizada integralmente                                                                                                                             |
| `node --version` / `pnpm --version`                         | Comandos indisponíveis no PATH                                                                                                                      |
| Node em `C:/Program Files/nodejs`                           | Symlink aponta para NVM em diretório sem acesso nesta sessão                                                                                        |
| HTTPS ao npm / nodejs.org com curl                          | Conexão recusada                                                                                                                                    |
| Bun local                                                   | 1.4.2, executável disponível                                                                                                                        |
| Tentativa de instalação com Bun e cache local               | Dependências recusadas com `ConnectionRefused`; não produziu instalação nem lockfile                                                                |
| `pnpm typecheck`                                            | Não executou: pnpm não encontrado                                                                                                                   |
| `pnpm lint`                                                 | Não executou: pnpm não encontrado                                                                                                                   |
| `pnpm build`                                                | Não executou: pnpm não encontrado                                                                                                                   |
| `pnpm test:e2e` / `pnpm test:visual`                        | Não executaram: pnpm não encontrado                                                                                                                 |
| `pnpm dev`                                                  | Não iniciou: pnpm não encontrado                                                                                                                    |
| curl em `http://127.0.0.1:5177`                             | Conexão recusada, portanto smoke do projeto não passou                                                                                              |
| Análise sintática Bun de TS/TSX/JS                          | 86 arquivos, zero erros; não verifica tipos nem resolução de pacotes                                                                                |
| Resolução estática de imports locais                        | 229 imports, zero caminhos ausentes; exclui árvore gerada e pacotes externos                                                                        |
| JSONs de configuração                                       | Parse válido de package.json, tsconfig.json, components.json e tsr.config.json                                                                      |
| Assets                                                      | 12 WebP com dimensões esperadas; 12 AVIF gerados; ffprobe confirmou AV1 1200×1200 na variante inspecionada                                          |
| Compilador nativo TypeScript 7 local, configuração auxiliar | Confirmou ausência das dependências; não foi um typecheck válido do projeto. Identificou e permitiu corrigir inferência restrita do tipo de eventId |
| Revisão independente estática                               | Realizada; corrigidos riscos de sessão atrasada, idempotência, cotação, timer de cenário e busca após histórico                                     |
| `git add` e `git commit -m "Fase 1: fundação"`              | Bloqueados: acesso negado ao criar `.git/index.lock`. Nenhum commit criado                                                                          |

A porta 5173 já atendia outro projeto local (HTML identificado como Embratur). Esse HTTP 200 não foi contado como evidência da Kurio; a configuração usa 5177 e o Playwright não reutiliza um servidor preexistente.

Foram geradas 12 variantes WebP com Pillow 11.2.1 e 12 AVIF com FFmpeg/libaom disponíveis na máquina. O script oficial solicitado permanece em Sharp e deverá ser executado após instalação. Quatro PNGs originais foram copiados, sem import no bundle.

Pendências objetivas para validar integralmente a Fase 1: instalar/resolver pacotes e versionar `pnpm-lock.yaml`; gerar/versionar o worker MSW oficial; executar o pipeline Sharp e os comandos typecheck/lint/build; iniciar dev e comprovar resposta da Kurio por curl; executar os testes Chromium desktop/mobile e inspecionar as telas. Não foram produzidos relatórios Playwright ou Lighthouse com resultados fictícios.

O commit solicitado também permanece pendente por bloqueio de escrita em `.git`. A mensagem tentada foi exatamente `Fase 1: fundação`, sem trailers de coautoria. O arquivo preexistente e não versionado `design/FASE2.md` foi preservado e não incluído na tentativa de staging.
