# Brief técnico (fonte da verdade pra todas as fases)

Enunciado completo: `design/DESAFIO.md` (LER INTEIRO antes de qualquer fase).
Layout: prints dos frames do Figma em `design/screens/*.png` (desktop 1440 e mobile 414).
Estrutura/medidas dos nós do Figma: `design/metadata.xml` (x, y, width, height de cada camada; os nomes de texto às vezes estão em inglês, o texto visível nos prints é o que vale, em PT-BR).
Assets: `design/assets/nft-1..4.png` (artes 1254x1254, as únicas imagens do layout), `design/assets/icon-*.svg` (ícones exportados; pode usar lucide-react quando for o mesmo desenho).

## Identidade visual (tokens do Figma)
Marca: **KURIO** (wordmark texto, Roboto Mono Bold 14, tracking 1.4px).
Fonte única: **Roboto Mono** (400, 500, 700), self-hosted via @fontsource/roboto-mono (sem Google Fonts em runtime).

Cores:
- ink (fundo da página / texto sobre primário): #140D0A
- surface-card: #241612
- surface-dark: #38220F
- border: #3F2319
- border-soft: #55321F
- primary (botões): #D28A4C
- text-accent (preços, links ativos): #E89B55
- foreground / text-primary: #F5F1EB
- text-secondary: #CFB28C
- secondary (preço riscado, placeholder): #B39463
- background-elevated: #FBFBFB
- verde decorativo: #46A358

Tipografia (tamanho / line-height / peso):
- Display 43/70 Bold (título do hero, maiúsculas)
- Heading 28 Bold, 24/32 Bold, 22/16 Bold
- 18/16 Bold (títulos de filtro, preço em card), 18/24 Bold
- 17/16 Bold
- 16 Regular/Medium/Bold (nav, nome de NFT 16/16)
- 15/40 Regular e Bold (itens da lista de filtros), 15/16 Medium (abas)
- 14/24 Regular (parágrafos), 14/22, 14/30 (links de rodapé), 14/16 Medium tracking 1.4px
- 13/22, 12/14 Bold, 12/16 Medium, 10 Medium (badge do carrinho), 9 Bold (chip de carteiras)

Raios: botões 6px, paginação 4px, cards de NFT imagem 15px, hero 24px, cards de blog/promo 8px, destaque 22px.
Container desktop: 1200px centralizado (padding lateral 120 em 1440). Seções da home separadas por 96px.

Referência do código gerado pelo Figma da home desktop (útil pra medidas): sidebar de filtros 310px com p-20, gap 40 entre grupos; grid de produtos 3 colunas de 258px com card de 300px de altura (surface-card) e arte 250x250 rounded-15 dentro; gap vertical 72 entre linhas; paginação quadrados 35px; header: logo 160 | nav gap 40 (item ativo com sublinhado accent) | ações gap 28 (busca 20px, carrinho 24px com badge 16px accent, botão Entrar 100x35 primário com ícone logout); hero 450px de altura com arte 450x450 rounded-24 à direita; footer 1200 com 3 medalhões (círculo primário 74px com letra W/C/D) + newsletter, faixa surface-dark 88px com KURIO/contato, 4 colunas de links, copyright "© 2026 Kurio. Propriedade digital para todos."

## Decisões de arquitetura (manter em todas as fases)
- pnpm, Vite 8, React 19, TypeScript strict.
- Tailwind CSS v4 (@tailwindcss/vite) com os tokens acima em `@theme`; shadcn/ui (componentes copiados em `src/components/ui`, re-tematizados com os tokens; usar Dialog, Sheet/Drawer, Select, Input, Label, Button, Checkbox, Slider, RadioGroup, Tabs, Sonner/toast, Skeleton etc).
- TanStack Router com **file-based routing** (@tanstack/router-plugin) e search params validados com zod; rotas privadas com `beforeLoad` redirecionando pro login com `redirect` na search.
- TanStack Query para tudo que é remoto; query keys em fábrica única (`src/lib/query-keys.ts`) incluindo o userId nas chaves privadas.
- Axios: uma instância em `src/lib/http.ts` (baseURL `/api`, timeout configurável, interceptors de sessão/expiração, `AbortSignal` da Query repassado).
- Contratos tipados com zod em `src/contracts/*` reaproveitados pela UI, pelo cliente e pelos handlers MSW.
- Valores ETH: strings decimais em todo o transporte; cálculos com `big.js` (ou decimal.js); nunca `number` pra dinheiro.
- MSW 2 no browser (service worker em `public/`), ligado por `VITE_ENABLE_MOCKS=true` (padrão true, inclusive no build de demonstração/deploy). Banco simulado em `src/mocks/db` com persistência em localStorage e reset para cenário conhecido.
- Cenários de rede/falha selecionáveis por query string `?scenario=` e por um painel de dev (ex: `/__mocks` ou um botão flutuante discreto) e por API (`window.__mocks`) pros testes Playwright. Determinísticos (seed fixa).
- Socket.IO: cliente `socket.io-client` real; servidor simulado com `@mswjs/socket.io-binding` (msw `ws` link). Eventos `nft.updated` e `order.updated` com `{ eventId, resource: {type,id}, version, payload, occurredAt }`; cliente deduplica por eventId e ignora version <= atual.
- Auth: sessão por token (cookie simulado/localStorage do token, nunca senha). Senhas no mock guardadas como hash (SHA-256 via WebCrypto com salt). Usuários fictícios: `ana@kurio.dev / Kurio@123` e `bruno@kurio.dev / Kurio@123`.
- Idioma da UI: PT-BR. Sem emoji em lugar nenhum.
- Estrutura: `src/routes`, `src/features/<dominio>/{api,components,hooks}`, `src/components/{ui,layout}`, `src/contracts`, `src/mocks/{handlers,db,fixtures,scenarios,socket}`, `src/lib`.
- Testes: Playwright em `tests/e2e`, projetos chromium desktop (1440) e mobile (390); visual em `tests/visual`.
