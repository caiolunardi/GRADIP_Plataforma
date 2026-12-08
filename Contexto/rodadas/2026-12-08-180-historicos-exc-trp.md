# Rodada 180 — históricos da Exclusão e do Trancamento parcial

08/12/2026, Brasília. Feita pelo Claude a pedido do responsável (escolheu "Históricos da Exclusão e do Parcial" na fila, enquanto termina os testes do gerenciador de setores).

Base: `main` em `6d7d188`. Branch `claude/historico-exc-trp-20261208`.

## Entregas

- `laboratorio/pessoas-reais/historico-itens.mjs`: leitura e plano das duas planilhas e SQL idempotente de cada pedido (guardado pelo evento `MIGRADA`, gravado por último). Grava `sol_solicitacoes` (origem `MIGRACAO`), `exc_pedidos`/`trp_pedidos` com `origem_planilha=1`, habilitações da Exclusão, os itens por disciplina, os textos restritos (observações; justificativa no Parcial) e a linha do tempo (recebida, concluída, aviso enviado, migrada). Nada na fila `int`.
- `historico-itens-operacao.mjs` e os modos `-HistoricoExc` e `-HistoricoTrp` do `ImportarPessoas.ps1`: com `-Plano`, só leitura e plano privado; sem, backup do D1, carga em grupos de 10 pedidos e conferência (pedidos migrados, disciplinas gravadas, `foreign_key_check`). Resumo sanitizado em `RESUMO_HISTORICO_EXC_SANITIZADO.json`/`..._TRP_...`.
- Exclusão: colunas pela posição A–T (como o Painel e o gerenciador do legado), linhas agrupadas pelo Pedido ID; a Situação de cada linha decide a disciplina; sem data de conclusão no legado, vale a do pedido, com nota no evento.
- Parcial: colunas pelo título, "Disciplina 1" a "Disciplina 6"; "Concluído" tranca todas na data de conclusão do legado.
- Decisão aplicada sem pergunta: o legado só registra o pedido inteiro como concluído, então todo item concluído migra como EXCLUIDA ou TRANCADA (o DDL 20_exc.sql já dizia "concluído do legado = EXCLUIDA"), com `decidida_por` vazio. Nenhum indeferimento é inventado.

## Verificação (local, dados fictícios)

- `historico-itens.test.mjs` 4/4: leitura e cabeçalhos; EXC com agrupamento, decisão por linha, habilitações, disciplina do catálogo, idempotência e sem e-mail; TRP com Registro ID repetido, créditos inválidos, disciplina repetida, aviso interrompido, justificativa restrita; operador com plano sem escrita, execução com backup e retomada sem duplicar.
- `operacao`, `historico-trt`, `historico-hab` e `atualizar-portal` 17/17.

Sem migration, publicação, D1 remoto ou e-mail. O adaptador não muda.
