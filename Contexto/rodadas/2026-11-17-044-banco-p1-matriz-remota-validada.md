# Rodada 044 — Matriz do P1 remoto reavaliada

Em 17/11/2026, o responsável executou a matriz corrigida sobre as saídas preservadas da prova com dados fictícios no D1 descartável. O roteiro que gerou a prova estava em `2606eb3`. A análise das saídas usou o checkout `6828248735233c107dff93ba45d333bcc582b018` da branch `audit/p1-retomada-binding-20261116`.

O responsável informou esta última linha do PowerShell.

```json
{"resumo":{"modo":"remoto","itens":53,"ok":53,"falhos":[]}}
```

A matriz confirmou as etapas padrão, incluindo a aplicação das 18 migrations, os cenários no binding remoto, os controles, as medições e a recuperação. C9 foi avaliado pelo efeito da recusa e C13g pela sonda remota dedicada, conforme a [rodada 043](2026-11-16-043-banco-p1-reavaliacao-do-relogio.md). Os resultados brutos de cada cenário continuam nas evidências da execução.

## Encerramento do ensaio

O banco descartável ainda aguarda a etapa `limpeza`. Preservar uma cópia da pasta `saidas` e usar o workspace original do ensaio com o Wrangler na conta institucional. Executar apenas `-Etapas limpeza` com o roteiro em `6828248`. O comando usa o alvo fixado em `prova.json`, reconfirma a conta, o nome e o UUID antes da exclusão e exige uma nova listagem válida sem o banco. A etapa acrescenta duas verificações à matriz remota. [Roteiro de encerramento](https://github.com/caiolunardi/GRADIP_Plataforma/blob/6828248735233c107dff93ba45d333bcc582b018/docs/banco/ensaios/P1_REMOTO.md#10-encerramento).

O relatório de aceite do P1 deve incorporar a evidência de exclusão e as decisões pendentes sobre ADR-B004, ADR-B007 e capacidade (DP-16). O aceite do P1 precede a abertura do P2.
