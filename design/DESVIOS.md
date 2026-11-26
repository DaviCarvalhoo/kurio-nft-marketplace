# Desvios em relação ao Figma

Autoridade visual: os 15 arquivos em `design/screens`, inspecionados antes da implementação. As artes originais são reutilizadas, com Roboto Mono local e os tokens do brief.

- Os frames mobile têm 414 px; a entrega também funciona em 390 e 768 px. As molduras arredondadas de aparelho não são desenhadas em torno da página web. Conteúdo abaixo da dobra continua acessível por rolagem.
- Contagens, badge, paginação, preço, estoque, descontos, taxas e total representam a API. O catálogo mantém 72 NFTs e oito páginas; os números ilustrativos dos prints não são fixados na interface. A taxa do mock existente é 0,003 ETH, em vez dos 0,016 ETH ilustrados.
- O checkout mostra somente carteiras cadastradas; provedores sem carteira correspondente ficam desabilitados e indicam como cadastrar. O cenário inicial tem uma carteira. No mobile, os dados do colecionador estão em “Editar dados do colecionador”, abaixo da seleção de carteira, preservando a composição principal do frame.
- Campos opcionais do contrato (ENS, indicação, nome do perfil, apelido, carteira secundária) não recebem asterisco de obrigatoriedade. Dados existentes preenchem os formulários. O contrato foi estendido para persistir os campos adicionais do layout e a observação do checkout.
- Edições esgotadas incluem a palavra “esgotada”; os limites de quantidade e indisponibilidade desabilitam os controles. Há erros, estados vazios, skeletons e revisão de compra adicionais aos frames.
- Avaliações exibem a nota e a contagem da API. Comentários individuais não são inventados; a aba informa sua indisponibilidade nesta demonstração. As quatro miniaturas repetem a arte disponível, como nas referências.
- Editorial, newsletter, recuperação de senha e ações sociais mostram avisos explícitos de indisponibilidade. Atividade, Ofertas, Arquivos e Suporte estão desabilitados e marcados “em breve”.
- O recibo identifica a transação e o explorador como simulados; usa um ícone de envelope do Lucide. A confirmação exige pedido `confirmed` e apresenta o snapshot, com detalhes extras do explorador local.
- Mobile: a barra inferior do frame de início também aparece em Perfil e Carteiras (que não têm frame mobile), com o item ativo destacado e badge do carrinho. O botão central abre a busca. Perfil e Carteiras usam atalhos em chips roláveis; os itens “em breve” ficam ocultos no celular. O rodapé completo é só do desktop, porque os frames mobile não o mostram. A paginação no celular mostra a primeira, a última e as vizinhas da atual, com reticências.
- `/login`, `/signup` e `/registro` redirecionam para `/entrar` e `/cadastro`, preservando o destino.
- Elementos interativos mantêm foco visível, descrições de erros e foco preso nos dialogs/drawers. O modal de autenticação escurece levemente a home; no mobile, vira página completa. Movimentos respeitam `prefers-reduced-motion`.

As capturas finais e o relatório de medidas ficam em `design/review/`. As baselines Playwright de início, detalhe, carrinho e pagamento ficam em `tests/visual/foundation.spec.ts-snapshots/`.
