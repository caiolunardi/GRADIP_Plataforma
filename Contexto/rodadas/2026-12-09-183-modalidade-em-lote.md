# Rodada 183 — modalidade em lote na Estrutura e grade em preparação (09/12/2026)

Pedido do responsável em 09/12/2026: a grade 2027/1, criada para testar o "ver como" das secretarias, não podia ser liberada porque cerca de 140 turmas estavam com "Falta marcar se é teórica ou prática". Ele precisa marcar a modalidade de todas na Estrutura Curricular e corrigir depois, se errar. Escolheu a marcação em lote com a grade acompanhando a Estrutura.

## Causa

A grade copia a modalidade da Estrutura só quando o semestre é criado (`turmasDaEstrutura`). Disciplinas sem modalidade na Estrutura viravam turmas sem modalidade, e marcar depois na Estrutura não chegava à grade. Não havia marcação em lote.

## O que mudou

- **Estrutura Curricular:** filtro "Modalidade" (Teórica, Prática, Não informada), coluna Modalidade na lista e ações em lote "Marcar como teórica" e "Marcar como prática" (`EC.DISCIPLINAS.MARCAR` com `acao` `TEORICA`/`PRATICA`), com o valor anterior em `ec_historico`. Sem operação nova e sem migration.
- **Grade em preparação:** a turma sem modalidade marcada na grade segue a modalidade da Estrutura na leitura (`gh.seguirEstrutura`), inclusive as correções feitas depois de criar o semestre. O que a Graduação marca na grade prevalece. `GH.CICLO.LIBERAR` grava a modalidade lida da Estrutura nas turmas sem ela e recusa (`PREPARACAO_INCOMPLETA`) se faltar nas duas. Depois de liberada, a Estrutura não muda a grade.
- Cada módulo continua gravando só as próprias tabelas (PES-R08): a grade lê a Estrutura, a Estrutura não escreve na grade.

## Verificação

- `tests/banco/p4_gh.test.mjs`: dois testes novos (lote, filtro, Graduação prevalece, correção teórica → prática, liberação grava, Estrutura não muda grade liberada; liberação recusada sem modalidade em lugar nenhum).
- `tests/frontend/estrutura-modalidade.test.mjs`: mensagem do lote.
- `node scripts/verificar.mjs` completo no contêiner (relatório no PR).

## Publicação

`-AtualizarPortais` no PC de casa (sem migration). O adaptador Apps Script não muda.
