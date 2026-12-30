# N — Evolução e governança de schema

## Prova local de mudança compatível

`sql/002_schema_evolution.sql` adiciona coluna de termo opcional com `ALTER TABLE`. O teste cria registros antes, executa a migration e verifica preservação. É **expand**: novas colunas opcionais não removem contratos anteriores. A aplicação precisa tolerar leitores antigos, preencher e validar em fase posterior (migrate), só depois contrair.

## Prova local de reconstrução

`sql/004_rebuild_schema.sql` cria `person_email__new`, copia dados, elimina a tabela antiga **folha**, renomeia e recria índices, tudo com `BEGIN IMMEDIATE`/`COMMIT`. O teste executa `PRAGMA foreign_key_check`, verifica os registros pré-existentes e o novo índice único de email principal. A nova coluna é preenchida com default `0` sem alterar semântica anterior.

**Alerta reproduzido:** reconstrução de tabela-pai já referenciada (tentativa com `migration_batch` e `migration_lineage`) pode falhar no COMMIT com FK, embora a verificação intermediária não detecte problema. `defer_foreign_keys` não é licença para apagar/recriar pai sem resolver relações e a versão real do SQLite. Não foi homologado um procedimento geral de rebuild de tabelas referenciadas. Exige clone, ensaio de plano específico, verificação e rollback completo antes de qualquer migration real.

## Controle operacional necessário

- Um único mecanismo para migrations imutáveis (versão + SHA-256 em `schema_migrations`). Não “editar uma migration aplicada”; criar outra.
- `preflight`: tamanho, schema atual, backup, plano de rollback, constraints pré/pós, revisão por responsável, janela e fonte fixa.
- Aplicação deve ser compatível com `N` e `N+1` durante rollout. Deploy de schema **antes** de código que depende de novas colunas; contração somente após todos consumidores migrarem.
- Critérios para `DROP`/renomeação: inventário de FKs/índices/triggers/views/queries, snapshot lógico completo, upgrade numa cópia, relatório de dados divergentes, teste de recuperação, homologação humana.
- Mudanças de política/autorização passam por avaliação de permissões e logs, não são mera otimização DDL.

## Compatibilidade D1

Cloudflare D1 usa SQLite, mas SQL e limites de transação devem ser testados com `wrangler d1 execute --local` em versão registrada do Wrangler e em isolamento de conta de homologação, sem valores reais. **Wrangler indisponível nesta execução: zero provas D1.** Não converter 36 testes SQLite em “36 testes D1”.
