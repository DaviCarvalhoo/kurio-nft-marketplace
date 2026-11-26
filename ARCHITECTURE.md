# Fundação Kurio — Fase 1

## Fronteiras

`src/contracts` é a fonte dos schemas Zod e dos tipos compartilhados. `src/mocks` contém todos os dados fictícios, persistência, cenários e regras do servidor simulado. Componentes e hooks acessam REST exclusivamente por `src/lib/http.ts`; nenhum resultado fictício é construído no cliente. `src/features` agrupa APIs, hooks e componentes por domínio. `src/routes` registra rotas por arquivos; o plugin/CLI TanStack gera `src/routeTree.gen.ts`.

Tailwind 4 define os tokens do brief em `@theme`. Os componentes em `src/components/ui` seguem as composições shadcn, usam Radix e foram retematizados. Roboto Mono 400/500/700 é importada do pacote local. A Fase 1 usa telas funcionais simples; não pretende concluir a composição final do Figma.

## Contratos REST

Base `/api`. JSON; falhas têm `{code, message, fieldErrors?}`. `fieldErrors` associa nomes dos campos a listas de mensagens. Entrada inválida usa 422 (JSON malformado, 400); recurso inexistente 404; identidade ausente/inválida/expirada 401; pedido de outro usuário 403; conflitos de cadastro, estoque, preço e idempotência 409; indisponibilidade transitória 503. O catálogo permanece público.

| Método e caminho                       | Entrada / saída                                                                                       |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| POST `/auth/signup`                    | name, email, password, guestCartId? → Session (201)                                                   |
| POST `/auth/login`                     | email, password, guestCartId? → Session                                                               |
| GET `/auth/session`                    | Bearer token → Session                                                                                |
| POST `/auth/logout`                    | Revoga token → `{ok:true}`                                                                            |
| POST `/auth/expire`                    | Expira sessão autenticada → `{ok:true}`                                                               |
| GET `/nfts`                            | q, collections repetidas, networks repetidas, minPrice, maxPrice, sort, tab, page, pageSize → Catalog |
| GET `/nfts/:nftId`                     | ID ou slug → Nft                                                                                      |
| GET `/favorites`                       | Sessão → `{userId,nftIds}`                                                                            |
| PUT / DELETE `/favorites/:nftId`       | Adiciona/remove → favoritos atuais                                                                    |
| GET `/cart`                            | Bearer ou X-Guest-Cart-Id → Cart                                                                      |
| POST `/cart/items`                     | nftId, editionId, quantity → Cart (201; soma quantidade)                                              |
| PATCH `/cart/items/:nftId/:editionId`  | quantity → Cart (substitui quantidade)                                                                |
| DELETE `/cart/items/:nftId/:editionId` | Remove item → Cart                                                                                    |
| PUT / DELETE `/cart/coupon`            | `{coupon}` / sem corpo → Cart                                                                         |
| POST `/quotes`                         | `{coupon?,acceptChanges?}` → Quote                                                                    |
| POST `/orders`                         | Idempotency-Key + quoteId, walletId, network, collector? → Order (201 ou 200 em replay)               |
| GET `/orders`                          | Sessão → pedidos do usuário                                                                           |
| GET `/orders/:orderId`                 | Sessão → estado e snapshot do recibo                                                                  |
| GET / PATCH `/profile`                 | Consulta / name, email, bio, avatar (data URL) → Profile                                              |
| PUT `/profile/password`                | currentPassword, newPassword → `{ok:true}`                                                            |
| GET / POST `/wallets`                  | Consulta / kind, label, address, network → Wallet[] / Wallet (201)                                    |
| PATCH `/wallets/:walletId`             | Mesmos campos de cadastro → Wallet                                                                    |

Schemas completos: `auth.ts`, `nft.ts`, `commerce.ts`, `common.ts` e `events.ts` em `src/contracts`. ETH é string decimal com até 18 casas no transporte; somas, multiplicação, comparação e descontos usam Big.js. Quantidades e disponibilidade são inteiras. Os dados do catálogo são determinísticos (seed 2026), com 72 NFTs, nove coleções, três redes e quatro artes fornecidas reutilizadas.

## Sessão, persistência e isolamento

O banco guarda `schemaVersion:1` em `kurio.db.v1`; somente os mocks o acessam. Contém hashes com salt, sessões de uma hora, catálogo, favoritos, carrinhos, carteiras, cotações e pedidos. `kurio.token` guarda somente o token usado em Authorization; nenhuma senha é persistida. Hash SHA-256/WebCrypto é adequado à demonstração local, sem pretensão de substituir um mecanismo real de autenticação.

Carrinhos anônimos usam `kurio.guestCartId` e são persistidos no banco local do mock. Login/cadastro consome o carrinho visitante, soma quantidades com limites de estoque/edição, preserva o cupom e elimina o carrinho visitante consumido. A próxima visita anônima começa com outro ID.

As query keys privadas começam com `['private',userId,...]`; as do visitante com `['guest','guest:ID',...]`. Logout, expiração e troca de conta cancelam/removem essas consultas, cancelam a consulta de sessão e desconectam listeners/socket. Respostas de sessão e mutations são conferidas contra o token atual. Um 401 atrasado de outra sessão não remove o token atual. Rotas privadas executam `beforeLoad` e retornam ao login com o destino original. Redirecionamentos pós-login aceitam apenas caminhos locais.

## Cotações, estoque e pedidos

A cotação tem validade de dois minutos e registra a versão do carrinho e de cada NFT. Contém subtotal, desconto, taxa, total, itens e issues. Alterações recebidas por socket invalidam catálogo/carrinho/cotação; a tela apresenta aviso. Aceitar novos valores atualiza as versões observadas, gera cotação nova e exige nova revisão. Cotações ativas são renovadas antes da expiração; conflitos de preço/estoque também invalidam os recursos.

O servidor revalida propriedade da cotação, validade, conteúdo do carrinho, cupom, preço, estoque e carteira/rede antes de criar um pedido. Itens pendentes reservam disponibilidade. Recibos copiam o snapshot da cotação e da carteira; não consultam valores futuros do catálogo.

Uma tentativa guarda **chave e corpo exato** em `sessionStorage` por usuário. Timeout e falhas de rede/autenticação conservam ambos para recuperar o mesmo pedido. A mesma chave e corpo recupera o mesmo ID; outra entrada com a chave retorna 409 IDEMPOTENCY_CONFLICT. A limpeza da tentativa exige pedido terminal com a mesma chave recebido pelo POST ou exibido pelo hook do recibo; consultar recibo antigo não remove uma tentativa nova. Um evento terminal recebido enquanto o POST ainda aguarda resposta não apaga a tentativa: mesmo com o carrinho já esvaziado, o checkout oferece recuperar o recibo após timeout e refresh.

O pedido nasce `pending` e termina `confirmed` ou `declined`. Timer controlável resolve pedidos e persiste o prazo; o bootstrap retoma timers após refresh. Estados terminais são imutáveis. Confirmação reduz o estoque e remove do carrinho somente quantidades compradas. Recusa preserva os itens. A tela exibe confirmação somente após resposta REST/evento confirmado. GET com polling de dois segundos complementa o socket enquanto pendente. Referência da transação e URL `example.com` são explicitamente simuladas; não há link que aparente explorar uma blockchain real.

## Cache e tempo real

TanStack Query: `staleTime` padrão 30 s; retenção de cache 5 min; refetch ao focar a janela. Queries GET podem repetir uma vez em falhas de rede/5xx; 4xx não repetem. Mutations não repetem automaticamente. Axios recebe AbortSignal das queries e usa timeout padrão de 8 s. Chaves de catálogo incluem todos os filtros e a paginação; respostas fora de ordem não substituem outra busca. Favoritos fazem atualização otimista com snapshot e rollback.

Socket.IO usa o cliente real com `transports:['websocket']`, namespace padrão, origem atual e path `/socket.io/`. MSW intercepta WebSocket por `ws.link`, usando `toSocketIo(connection)` de `@mswjs/socket.io-binding` 0.2.0 e `io.client.emit` para os eventos. O MSW 2.15 remove o prefixo `/socket.io/` antes do matching; por isso o link corresponde à raiz da origem. O binding produz o handshake Engine.IO/Socket.IO, mas não agenda heartbeats: o handler envia o ping Engine.IO `2` a cada 25 segundos, e o cliente real responde com pong. Fechar a conexão elimina o timer e a assinatura do banco. O bootstrap carrega a aplicação/cliente somente depois de iniciar MSW. Token é fornecido em `auth` e na query para o servidor simulado identificar a conexão; não se deve transportar tokens de produção dessa forma. A filtragem por conexão implementa o isolamento de usuário sem depender de rooms do binding; `order.updated` só é enviado à identidade proprietária, e `nft.updated` é público.

Envelope: `{type,eventId,resource:{type,id},version,payload,occurredAt,userId?}`. Payload contém o recurso completo. O cliente valida o schema, deduplica eventId, compara versão com cache e versão vista e ignora eventos de outra sessão. Catálogo, detalhe, carrinho e pedidos são reconciliados com REST após conexão/reconexão. Eventos gerados via controles alteram o banco e passam pelo mesmo transporte. Duplicatas retransmitem a mesma identidade; versões antigas não regridem o banco.

O binding suporta namespace padrão e eventos textuais; não há polling Engine.IO, namespaces customizados, ACKs ou anexos binários. Referência da API usada: [documentação oficial do binding](https://github.com/mswjs/socket.io-binding). A simulação roda em uma aba; não sincroniza múltiplas abas concorrentes como um servidor remoto. O banco local é visível ao navegador e não representa isolamento de segurança de backend real.

## Acessibilidade e assets

Labels, semântica de formulário, erros associados a formulário/campos, foco visível e toasts/status acessíveis. Dialog/Sheet Radix gerenciam foco e teclado. Skeletons usam shimmer com movimento desativado por `prefers-reduced-motion`. Textos de erro usam uma cor adicional clara para legibilidade no tema escuro. Mobile usa menu em Sheet, layouts empilhados e controles com alvos de toque.

Nenhuma arte foi substituída. `scripts/optimize-images.mjs` copia originais para `src/assets/originals` (sem importá-los) e gera WebP/AVIF 400/800/1200 px. Somente variantes otimizadas entram no glob do bundle. Geração inicial nesta sessão usou ferramentas locais disponíveis, pois a instalação de Sharp foi bloqueada; o script solicitado permanece em Sharp para execuções reproduzíveis.

## Limitações e próximos passos

- A Fase 2A usa dependências, lockfile e worker já presentes no repositório. Evidência das verificações executadas em `docs/VERIFICATION.md`.
- Composição final do Figma, baselines visuais definitivas, auditoria Lighthouse e deploy não são entregas concluídas da Fase 1.
- O reset é integral por aba. Persistência pode falhar se localStorage estiver indisponível ou cheio; a simulação não é indicada para dados reais.

## Interface — fase 2B

As nove telas e suas adaptações mobile usam os tokens, fonte local e artes de `design/BRIEF.md`. Os 15 prints foram inspecionados com a ferramenta de imagem; medidas complementares vieram de `design/metadata.xml`. Header/footer, cards, steppers, imagens responsivas, menu de conta e carrosséis são compartilhados. As diferenças intencionais estão em [design/DESVIOS.md](design/DESVIOS.md).

O catálogo conserva busca, filtros combináveis, abas, ordenação e paginação na URL. Busca desktop e filtros mobile usam Sheet/Radix com foco preso e retorno ao acionador. O detalhe oferece galeria/zoom, seleção de edição com texto de esgotamento, compra com redirecionamento e favoritos otimistas. Conteúdo editorial permanece estático, com avisos claros nas ações fora do escopo.

Autenticação, dados do perfil, senha, carteiras e checkout usam react-hook-form e resolvers zod. Perfil ganhou username, ENS e apelido; carteiras ganharam metadados do formulário e provedor. Esses campos atravessam o contrato e o banco MSW. Cadastro usa o nome de usuário como nome de exibição inicial, editável no perfil. Endereços Ethereum/Polygon aceitam 0x + 40 hex ou ENS (incluindo subdomínios); Solana preserva a validação Base58 da fundação. Conflitos de usuário/e-mail e confirmação de senha são tratados.

Antes do POST de pedido, a interface consulta novamente a cotação, compara itens, cupom, desconto, taxa e total e solicita outra revisão quando necessário. A API continua sendo a autoridade final. O recibo usa exclusivamente o snapshot confirmado, com explorador local explicitamente simulado.

O autoCodeSplitting do Router permanece habilitado; rodapé e Embla/carrosséis têm chunks separados. O transporte Socket.IO passou a ser importado depois da primeira renderização. Uma geração cancela importações atrasadas após logout/desmontagem, preservando isolamento e descarte de eventos da fundação. O chunk principal medido caiu de aproximadamente 541 kB para 509 kB (163 kB gzip); o mock MSW também possui custo próprio, necessário na demonstração.

Capturas de todas as rotas em 1440, 768 e 390 estão em `design/review/`, incluindo páginas inteiras e primeiros viewports mobile. Baselines dos quatro fluxos principais estão em `tests/visual/foundation.spec.ts-snapshots/`. As verificações de reflow incluem largura efetiva de 720 px, correspondente a 200% em uma janela de 1440 px. Resultados de execução atualizados em `docs/VERIFICATION.md`.
