# Rodada 189 — Exclusão de disciplinas e Trancamento parcial no padrão compacto (16/12/2026)

Etapa 1 da revisão de UX, segunda parte. O responsável aprovou o modelo da HAB em 16/12/2026, às 10h53, e pediu o mesmo em todos os gerenciadores. O Trancamento total foi na rodada 188 (PR #119). Esta rodada leva o padrão aos dois gerenciadores com decisão por disciplina. Intercambistas, Colação, BUSP e a Central como entrada única vêm depois.

## Regras preservadas

As regras dos dois serviços não mudam:

- a decisão continua por disciplina (EXC-R12, TRP-R06), com motivo obrigatório quando indeferida;
- a última decisão conclui o pedido (EXC-R05, TRP-R05);
- reabrir uma disciplina corrige engano e devolve o pedido a pendente (EXC-R13, TRP-R08).

O aviso com o resultado (EXC-R14, TRP-R09) segue a decisão do responsável para a HAB (16/12/2026, 08h16): uma caixa "Avisar o aluno por e-mail", marcada por padrão e que pode ser desmarcada, gravada no mesmo Salvar. Como o e-mail traz o resultado de todas as disciplinas, a caixa só fica disponível quando todas as pendentes têm decisão marcada. Quem salva só parte avisa depois, pela aba E-mails ou pelo botão da faixa "Situação".

## O que muda na tela

- **A fila vira cartões clicáveis.** Cada cartão mostra nome, nº USP, códigos das disciplinas, quantas faltam decidir (ou o resultado, em Concluídos), a data e o e-mail do pedido.
- **O pedido abre na janela sobreposta**, arrastável e com "Abrir em janela separada". Os dados aparecem em "rótulo: valor".
- **Saem Referência, Origem e o Histórico do atendimento.** A trilha continua em `sol_eventos`. A busca ainda acha o pedido pela referência, pelo e-mail e pelo código da disciplina.
- **O bloco Atendimento lista as disciplinas.**
  - Cada pendente tem **Excluir** (ou **Trancar**) e **Indeferir**, que se excluem. Indeferir abre o motivo daquela disciplina, e "Desmarcar" desfaz a escolha.
  - As decididas mostram o resultado, a data, quem decidiu e o motivo, além de "Reabrir para corrigir" com confirmação.
  - Embaixo ficam **Avisar o aluno por e-mail** e um **Salvar** no rodapé.
- Saem "Registrar exclusão" ou "Registrar trancamento" por disciplina, o indeferimento em dois cliques e o botão "Atualizar pedido".
- **Notas e E-mails viram abas.**
- **Guia numa linha**, como no TT e na HAB.
- **Filtros com o rótulo ao lado da caixa** ("Situação [Pendentes]"), pedido do responsável em 16/12/2026, 13h28, para todos os campos de busca do portal. Nesta rodada vale para os quatro gerenciadores (HAB, TT, Exclusão e Parcial), pelo `compacto.css`. A 1440 px os filtros ocupam duas linhas curtas, em vez de uma com rótulos em cima (+17 px). No celular, a ficha fica 110 px mais curta. As outras telas seguem o padrão quando forem revistas.

Os dois gerenciadores, e também os formulários dos alunos, passam a usar os estilos de `[data-trt-host]` e o padrão compacto. Antes ficavam sem eles: os filtros empilhados e a tabela larga eram a inconsistência P7 do levantamento. Campos, textos e regras dos formulários são os mesmos. A altura a 1440 px caiu de 2.664 para 2.595 px na Exclusão e de 3.083 para 3.004 px no Trancamento parcial.

## Servidor (sem migration)

- `EXC.ITEM.DECIDIR` e `TRP.ITEM.DECIDIR` aceitam também a forma `{id, versao, decisoes:[{ordem, decisao, motivo?}], avisar?}`. A forma antiga (`{id, versao, ordem, decisao, motivo?}`) continua aceita.
- Na forma em lote, tudo vai num batch: as decisões, a conclusão quando não sobra pendente e, com `avisar: true` fora do ensaio, a mensagem `AVISO_CONCLUSAO` com o resultado (mesmo texto do `*.ALUNO.AVISAR`).
- Se `avisar` vier verdadeiro sem que a operação decida todas as pendentes, a operação é recusada com `ITEM_PENDENTE`.
- Cada disciplina tem as mesmas precondições da forma antiga (existe, está pendente). Também gravam igual a auditoria `aud_alteracoes` de situação e motivo, e o evento interno.
- Código comum em `worker/banco/decisao-itens.mjs`. Mensagens em `mensagemDoResultadoExc` e `mensagemDoResultadoTrp`.
- As filas (`EXC.PEDIDOS.LISTAR`, `TRP.PEDIDOS.LISTAR`) devolvem o e-mail do pedido.

## Código

- `src/ui/decisao-disciplinas.js` (novo) concentra fila, ficha, bloco Atendimento, E-mails, próximo passo e guia dos dois serviços. `exc-gerenciador.js` e `trp-gerenciador.js` passam a ter só a configuração de cada serviço e os relatórios.
- `src/modules/exclusao-disciplinas.js` e `trancamento-parcial.js` ganharam as ações `salvar`, `desmarcar`, `aba` e `janela`, com a janela separada pelo canal `gradip-atendimento` (serviços `EXC` e `TRP`). Saíram as ações `excluir`, `trancar` e `indeferir`.
- `src/modules/routes.js` mantém `janela=1` nos dois gerenciadores.
- Em `src/design/trancamento-total.css` e `compacto.css`, os seletores incluem `[data-exc-host]` e `[data-trp-host]`, e há estilos novos para a lista de disciplinas (`ger-itens`, `ger-item`).

## Verificação

- `tests/banco/p4_exc.test.mjs` e `p4_trp.test.mjs` têm um teste novo cada um, com várias disciplinas num Salvar. Ele cobre:
  - decisão parcial sem aviso;
  - recusa de `avisar` sem decidir todas;
  - conclusão com aviso no mesmo batch;
  - motivo obrigatório;
  - campos inválidos.
- `tests/frontend/exclusao-disciplinas.test.mjs` e `trancamento-parcial.test.mjs` cobrem:
  - os cartões;
  - a ficha sem Referência, Origem ou Histórico;
  - os radios só nas pendentes;
  - Salvar e aviso habilitados conforme a marcação;
  - o motivo escapado;
  - `decisoesParaSalvar` e `mensagemDoSalvar`.
- `tests/banco/seguranca_correcoes_20261207.test.mjs` (S-03): os botões que escapam o rótulo passam a ser procurados em `gerenciador-compacto.js` e `decisao-disciplinas.js`. Os arquivos da Exclusão e do Parcial não montam botão.
- Resultados de `npm run verificar`: dados ok, frontend 237/237, banco 445/445, serviços 87/87, laboratório 62/62 e navegador 19/19.
- P4 das telas de Exclusão e Parcial (`--grep "xclus|arcial|EXC|TRP"`): 56/56.
- Prints antes e depois em `ux-revisao/depois-exc-trp/` (pasta do projeto).
