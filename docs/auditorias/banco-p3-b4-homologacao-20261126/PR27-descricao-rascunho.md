## Adendo de 26/11/2026 — distinção entre o histórico da candidata e a publicação real em homologação

O texto acima é o histórico da candidata no momento da abertura deste PR. Não foi apagado. O que segue registra o que ocorreu depois, em homologação, e não altera o produto em produção nem autoriza merge.

### Histórico da candidata (permanece)

- Revisão `06949b7beeba4d1d2211ad755722e541b3b74e52`, base `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`.
- Correção do limite de `retorno` em `INT.TAREFA.CONCLUIR` (defeito GRA-2-A1).
- No momento da abertura: PASS local (`npm run test:banco` 184/184, `npm run test:frontend` 86/86). O Docker sem rede constava como não executado na descrição original.
- Pacote de publicação posterior: `PACOTE_PUBLICACAO_REVISAO.md` (commit `8d132aa`).

### Publicação real em homologação (26/11/2026)

- Publicada **somente** no Worker `gradip-banco-homologacao`, tag `gra2a1-06949b7`, 100% do tráfego.
- Sem migration, merge, restauração de D1, mudança de segredo/variável/esquema, e sem produção.
- **S0:** PASS (leitura remota no D1 + HTTP sem escrita).
- **S5:** coberto pelos PASS locais (recusas 422/409), sem retorno forjado na homologação.
- **S1:** reconstruído por leitura do ciclo do adaptador de 26/11 10:27:21–10:27:32 America/Sao_Paulo, e confirmado com a G7 às 14:15. Três `DRIVE.CONFERENCIA.EXECUTAR` `CONCLUIDA`, `resultado_json` igual ao retorno inteiro, divergências do retorno vazias. **Aprovado somente para páginas pequenas (2, 8 e 8 itens).** O caminho de retorno >4000 caracteres permanece para S2.
- **S2–S4:** não executados. Só depois do fecho registrado do lote B5 (B5 permanece para 27/11).
- **S6 (no instante da publicação):** nada a limpar no sentido da publicação. Não substitui a limpeza posterior das fixtures de ensaio.

O driver de laboratório permanece fixado no produto original `5c8376c` e pode continuar a emitir bloqueio GRA-2-A1. Esse FAIL/PARCIAL do driver não deve ser convertido em PASS por alteração de código. O aceite funcional da correção no Worker publicado é um veredito de revisão, separado do retorno do driver.
