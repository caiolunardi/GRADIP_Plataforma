# Rodada 197 — selo do avatar igual à fila da Central (16/12/2026)

## Pedido

O responsável notou, no portal publicado, o selo do avatar com 4 pendências e a fila da Central com "Todos 3". Escolheu, por cartão de decisão em 16/12 (22h52), a opção **"Fila completa e selo = pedidos"**.

## Causa

- O selo, o menu lateral e o número do "Para fazer" somavam tarefas: pedidos pendentes, mas também e-mails não entregues, concluídos sem aviso, processos de colação em andamento, 2ª via emitida sem aviso de retirada e as disciplinas (não os pedidos) dos Intercambistas.
- A fila da Central só trazia TT, Habilitação, Exclusão, Parcial e a análise do BUSP. Ficavam de fora a Colação, os Intercambistas, a emissão do BUSP e a Contabilidade.

## O que mudou

- **Fila da Central completa.** Entram:
  - **Colação de grau** (pedidos com identificação a conferir ou encaminhamento bloqueado). O card abre a ficha em Diplomas (`?aba=pedidos&pedido=`), porque a ficha da Colação é uma página.
  - **Intercambistas** (um card por pedido com disciplina pendente, inclusão e exclusão). Abre na própria Central.
  - **2ª via do BUSP aguardando emissão**, junto da análise.
  - **BUSP · Contabilidade** (perda/extravio), que leva ao Painel do BUSP.
- **Selo = pedidos.** Cada tarefa da equipe diz quantos pedidos da fila representa (`pedidos`). O selo do avatar, o menu e o número do "Para fazer" somam só isso, igual ao "Todos". As demais tarefas (e-mail não entregue, concluído sem aviso, processos de colação, aviso de retirada) continuam listadas no "Para fazer", sem somar. O lado do aluno não muda.
- `MIX.PEDIDOS.LISTAR` com `resumo` devolve também `pedidos_pendentes`, a contagem de pedidos que vira cards. É só leitura, sem migration.

## Verificação

- `npm test` 242/242, com teste novo da regra.
- `tests/banco/p4_mix.test.mjs` 5/5, conferindo `pedidos_pendentes`.
- Navegador:
  - Colação: o card está na Central, leva à ficha em Diplomas, e o selo é igual ao "Todos";
  - Central;
  - Intercambistas;
  - Pessoas;
  - TT.
- P4: central, intercâmbio, BUSP, diplomas e painel financeiro, 98/98.
- Print com dados fictícios: selo 26 = "Todos 26" = "Para fazer 26". Colação, Intercambistas e Contabilidade foram simulados no navegador, só para o print.

Sem migration. Adaptador Apps Script sem mudança.
