# Rodada 192 — Colação e diplomas mais enxuta (16/12/2026)

Etapa 1 da revisão de UX, depois do BUSP (rodada 191). Decisão do responsável em 16/12/2026, 15h35 (cartão): a ficha do aluno **continua como página**, só mais compacta. Ela é um processo de quatro etapas, com anexos, análise de histórico e operações em lote, e não um pedido que se decide num Salvar.

## O que muda (só apresentação)

- **Lista de processos:**
  - título e ações numa linha;
  - filtros "Colação [ ] Etapa [ ] Buscar [ ] Aplicar filtros" numa linha, com o rótulo ao lado;
  - colação exibida como 2026/2;
  - nº USP ao lado do nome;
  - contagem e botões (CSV, imprimir, adicionar) na mesma linha;
  - tabela mais baixa;
  - "Com os selecionados [operação] Executar nos selecionados" numa linha.
- **Pedidos aguardando encaminhamento:** sem pedidos, vira uma linha só. Com pedidos, o bloco fica mais curto. A paginação só aparece acima de 50 pedidos, tanto aqui quanto na lista e em "Pedidos recebidos".
- **Pedidos recebidos:** filtros numa linha ("Colação", "Situação", "Buscar").
- **Ficha:**
  - nome, nº USP, colação, concordância e versão em duas linhas;
  - etapas em trilha, com a atual destacada e as concluídas com ✓. Antes os nomes saíam colados: "Dados pessoais2. Histórico escolar…";
  - campos em grade (RG, Celular e Contato numa linha);
  - caixas de marcação lado a lado;
  - botões na largura do texto.

Botões, textos, campos, operações e regras são os mesmos. Alturas a 1440 px: lista 1.901 → 1.060 px; ficha em Dados pessoais 2.134 → 1.605 px; no celular, lista 2.971 → 2.020 px.

## Código

- `src/ui/diplomas.js`: `renderListaDiplomas`, `entradaCol`, `filtrosPedidos`, cabeçalho e etapas da ficha.
- `src/design/compacto.css`: `[data-diplomas-host]` nas listas do padrão compacto e um bloco próprio da Colação.

## Verificação

- `npm test` 239/239; `tests/auditoria-b7` e `tests/colacao/acesso.test.mjs` 21/21.
- `tests/colacao/browser.test.mjs` 2/2, incluindo a conferência de que não há rolagem lateral a 320 px. A primeira versão do CSS rolava; foi corrigida.
- P4 (diplomas, colação, BUSP, intercambistas) 70/70.
- Etapa navegador: 18/19 na primeira execução. A falha estava em `tests/intercambio/browser.test.mjs`, que clicou em Fechar enquanto o Salvar ainda recarregava. A confirmação agora aparece só com a ficha reaberta, e o Fechar fica travado durante a gravação. Depois do ajuste, o teste passou 3/3.

Prints antes/depois em `/mnt/project-files/ux-revisao/depois-colacao/` (fora do repositório).

Sem migration. Adaptador Apps Script sem mudança.
