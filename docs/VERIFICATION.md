# Evidência de execução — 26/11/2026

Ambiente: Windows/PowerShell, sandbox de escrita restrito ao repositório, sem aprovação/escalonamento. Nenhuma verificação abaixo é inferida como aprovada a partir de código escrito.

| Verificação | Resultado observado |
| --- | --- |
| Leitura DESAFIO, BRIEF e FASE1 | Realizada integralmente |
| `node --version` / `pnpm --version` | Comandos indisponíveis no PATH |
| Node em `C:/Program Files/nodejs` | Symlink aponta para NVM em diretório sem acesso nesta sessão |
| HTTPS ao npm / nodejs.org com curl | Conexão recusada |
| Bun local | 1.4.2, executável disponível |
| Tentativa de instalação com Bun e cache local | Dependências recusadas com `ConnectionRefused`; não produziu instalação nem lockfile |
| `pnpm typecheck` | Não executou: pnpm não encontrado |
| `pnpm lint` | Não executou: pnpm não encontrado |
| `pnpm build` | Não executou: pnpm não encontrado |
| `pnpm test:e2e` / `pnpm test:visual` | Não executaram: pnpm não encontrado |
| `pnpm dev` | Não iniciou: pnpm não encontrado |
| curl em `http://127.0.0.1:5177` | Conexão recusada, portanto smoke do projeto não passou |
| Análise sintática Bun de TS/TSX/JS | 86 arquivos, zero erros; não verifica tipos nem resolução de pacotes |
| Resolução estática de imports locais | 229 imports, zero caminhos ausentes; exclui árvore gerada e pacotes externos |
| JSONs de configuração | Parse válido de package.json, tsconfig.json, components.json e tsr.config.json |
| Assets | 12 WebP com dimensões esperadas; 12 AVIF gerados; ffprobe confirmou AV1 1200×1200 na variante inspecionada |
| Compilador nativo TypeScript 7 local, configuração auxiliar | Confirmou ausência das dependências; não foi um typecheck válido do projeto. Identificou e permitiu corrigir inferência restrita do tipo de eventId |
| Revisão independente estática | Realizada; corrigidos riscos de sessão atrasada, idempotência, cotação, timer de cenário e busca após histórico |
| `git add` e `git commit -m "Fase 1: fundação"` | Bloqueados: acesso negado ao criar `.git/index.lock`. Nenhum commit criado |

A porta 5173 já atendia outro projeto local (HTML identificado como Embratur). Esse HTTP 200 não foi contado como evidência da Kurio; a configuração usa 5177 e o Playwright não reutiliza um servidor preexistente.

Foram geradas 12 variantes WebP com Pillow 11.2.1 e 12 AVIF com FFmpeg/libaom disponíveis na máquina. O script oficial solicitado permanece em Sharp e deverá ser executado após instalação. Quatro PNGs originais foram copiados, sem import no bundle.

Pendências objetivas para validar integralmente a Fase 1: instalar/resolver pacotes e versionar `pnpm-lock.yaml`; gerar/versionar o worker MSW oficial; executar o pipeline Sharp e os comandos typecheck/lint/build; iniciar dev e comprovar resposta da Kurio por curl; executar os testes Chromium desktop/mobile e inspecionar as telas. Não foram produzidos relatórios Playwright ou Lighthouse com resultados fictícios.

O commit solicitado também permanece pendente por bloqueio de escrita em `.git`. A mensagem tentada foi exatamente `Fase 1: fundação`, sem trailers de coautoria. O arquivo preexistente e não versionado `design/FASE2.md` foi preservado e não incluído na tentativa de staging.
