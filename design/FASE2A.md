# FASE 2A — Fazer a fundação compilar e funcionar de verdade

Toolchain (o sandbox não tem pnpm no PATH): veja .tools/README.txt. Use sempre .tools/node.exe + os bin de node_modules. Dependências já instaladas (não há internet; se faltar pacote, PARE e liste no final quais faltam, com versão, que eu instalo).

1. Leia design/DESAFIO.md e design/BRIEF.md. Releia o código de src/ (foi formatado com prettier).
2. Zere os erros de `tsc --noEmit` (rode tsr generate antes). Pontos conhecidos: Links/navigate para "/" sem `search` (defina os search params da home com defaults via zod `.default()`/`fallback` e `search: { middlewares: [stripSearchParams(defaults)] }` pra não serem obrigatórios); `quote.data` unknown (tipar os hooks com os contratos); union do mutation de carrinho; `@mswjs/socket.io-binding` — leia node_modules/@mswjs/socket.io-binding (README e .d.ts) e use a API real (`toSocketIo` com o `ws.link` do msw).
3. Zere o eslint.
4. `vite build` precisa passar.
5. Teste real no navegador: suba `vite.js --host 127.0.0.1 --port 5173` em segundo plano e escreva um script Playwright temporário (scripts/smoke.mjs, usando chromium de .tools/ms-playwright) que: abre /, espera o catálogo carregar via MSW, aplica busca/filtro (confere URL e resultados), abre um NFT, adiciona ao carrinho, faz login com ana@kurio.dev / Kurio@123, vai ao checkout, cria o pedido e verifica que chega ao estado confirmado via evento order.updated recebido pelo socket.io-client (confira no console/rede que o socket conectou pelo binding do MSW). Capture erros do console e falhe se houver. Corrija tudo até o smoke passar. Também teste window.__kurioMocks.setScenario('payment-declined') e 'order-timeout'.
6. Não reescreva a UI visual ainda (é a fase 2B), só o necessário pra funcionar.
7. Ao final, escreva um resumo curto do que mudou e do resultado do smoke. Não precisa commitar (o git é feito fora).
