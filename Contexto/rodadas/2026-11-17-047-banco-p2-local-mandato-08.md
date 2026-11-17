# Rodada 047 — Banco, P2 local, mandato 08: migrations do núcleo, unidade de trabalho e verificações

**Data local:** 17/11/2026 (America/Sao_Paulo). **Branch:** `claude/p2-migrations-nucleo`, a partir de `6828248` (head de `audit/p1-retomada-binding-20261116`). **PR:** rascunho para `audit/p1-retomada-binding-20261116`, sem merge; o número e o SHA final estão na descrição do PR.

**Natureza.** Preparação e validação local, sem conta. O Wrangler 4.162.0 rodou só com `--local` e `--persist-to`, em pastas temporárias, com dados fictícios. Nenhum D1 remoto foi criado, lido ou alterado. O mandato é o da [rodada 046](2026-11-17-046-banco-p1-aceite-e-mandato-08.md), com a D-041.

## Versões

| | SHA ou versão |
|---|---|
| Partida | `6828248735233c107dff93ba45d333bcc582b018` |
| Entrega do código | `3d97a61` (migrations, ferramentas, Worker, testes, CI e documentos) |
| SHA testado | `3d97a61fb4a96a40166f3736e8b4ec8405ca020c`, num clone limpo, com o Wrangler instalado do zero pelo roteiro |
| Evidências | o commit seguinte: `docs/banco/ensaios/p2-local/saidas/` e o SHA testado no `P2.md` |
| Ferramentas | Node.js v22.23.4, npm 10.9.9 (linux-x64); Wrangler 4.162.0, Miniflare 5.20261113.0-beta, workerd 1.20261113.1 |

## Resultado

- **Migrations.** `0001` a `0008` geradas do DDL anotado, com o corpo na forma A e, no fim, a linha de `sis_migracoes_registro` com o checksum I-3. Aplicação limpa num D1 local vazio; a segunda aplicação, sem pendência.
- **Conferências.** `ddl.mjs conferir` e `dicionario --conferir` com saída 0; `migracoes.mjs conferir` 47 de 47; catálogo do D1 5 de 5 (esquema, `d1_migrations`, registro, checksum e chaves estrangeiras); o modo de leitura do esquema de homologação, exercido no local, 5 de 5.
- **Unidade de trabalho.** Um batch por alteração, com a marca, o relógio do banco lido uma vez, a guarda com a autorização e a pré-condição, a classificação, as escritas e a auditoria, NEGADO, CONFLITO e RECUSADO no mesmo batch e com o mesmo instante, e a retirada da marca. Versão, CL-1 e I-1 (em sequência e em corrida), HMAC-SHA-256 com chave fictícia e CL-3.
- **Cadastro.** DP-07, DP-22, DP-23 e DP-26 como na D-041, com as reações de ace, doc e sol declaradas por módulo.
- **Testes.** 80 de 80 no D1 local: regras P2 do núcleo com o ID no nome, C1 a C13 sobre o tipo fictício, controles negativos das ferramentas e arquitetura (inclusive a configuração de homologação sem injeção de identidade).
- **Documentos.** D-039 a D-041 no Contexto da branch; ADR-B004 e ADR-B007 APROVADOS e o índice; a convenção do checksum (MIGRACOES.md, seção 3.1); as conferências da GOVERNANCA.md, seção 5; a CL-2, as decisões de cadastro e o aceite do P1 no plano; as evidências do P1 (exclusão do banco descartável, ajuste da DP-16) ligadas; as medições locais com a origem; a CPU por rotina pesada pendente na homologação.

## Pontos para o responsável

1. **DP-25** continua aberta: a exportação que só recarrega num D1 vazio depois de reordenada não é tratada pelo mandato 08 nem pela D-041.
2. **DP-16** foi ajustada pela D-041; as medições que decidem são as da homologação. As do P2 são locais e servem para comparar operações.
3. A homologação (criar o D1, aplicar, carregar os dados fictícios, ler o esquema e medir) depende da autorização operacional e da divisão de trabalho da D-040. `IMPRESSAO_CHAVE` vai como segredo do Worker, nunca em `vars`.
