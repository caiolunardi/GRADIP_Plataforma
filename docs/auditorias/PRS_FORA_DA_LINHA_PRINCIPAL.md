# PRs fora da linha principal — destino proposto (30/11/2026)

A consolidação da rodada 154 leva ao `main` a linha principal: #13 → #19 → #20 → `audit/p1-retomada-binding-20261116` (branch sem PR) → #21 → #22 → #27 → #37 → #38 … #52 → #53. Os 25 PRs abaixo **não** fazem parte dela: divergem da ponta e não entram no `main` com a consolidação.

Fechar um PR no GitHub não apaga a branch nem o histórico. O conteúdo continua acessível pelo número do PR e pelo nome da branch. **Nenhum PR foi fechado nesta rodada**: a decisão é do responsável.

## Grupo 1 — Auditorias e propostas de frontend/UX de 13 a 15/11 (fechar como histórico)

São documentos de pareceres e rascunhos do início do laboratório. A interface publicada evoluiu por outro caminho, com a P4, o design V3, as seções do aluno e Pessoas. As ideias que valem já viraram rodadas próprias.

| PR | Conteúdo | Proposta |
| --- | --- | --- |
| #2 | Auditoria ChatGPT de frontend, UX e LUX (rascunho) | fechar, histórico |
| #3 | Auditoria Grok de frontend e UX | fechar, histórico |
| #4 | P0, parecer consolidado de frontend/UX (CFUX/LUX) | fechar, histórico |
| #10 | P5, rastreabilidade de 36 CFUX e maturação LUX | fechar, histórico |
| #12 | Parecer Grok da P5 | fechar, histórico |
| #14 → #16 → #17 | P6, P6b e P6c: conteúdo e hierarquia das telas, cascata CSS por `@layer`, V3 sem opt-in. Nada disso está na linha principal (não há `@layer` em `src/`) | fechar como superados; reaproveitar ideias pontuais em rodada própria, se o responsável quiser |

> **Atualização de 15/12/2026.** O conteúdo de documentação dos grupos 2 e 3 foi levado à `main` ([HISTORICO_DA_CONCEPCAO.md](../banco/HISTORICO_DA_CONCEPCAO.md)). Os PRs desses grupos ficam só como registro; fechá-los continua com o responsável.

## Grupo 2 — Propostas de arquitetura do banco (fechar como histórico)

A D-039 (16/11) escolheu a base do Claude (`fb9d607`), que está na linha principal a partir do #13. As propostas concorrentes e o confronto são o registro dessa decisão.

| PR | Conteúdo | Proposta |
| --- | --- | --- |
| #1 | Proposta independente do Grok | fechar, histórico |
| #11 | Terceira proposta (ChatGPT) e confronto adversarial | fechar, histórico |
| #18 | Confronto das três propostas e recomendação (Claude), base da D-039 | fechar, histórico; a D-039 em `Contexto/DECISOES.md` já cita o resultado |

## Grupo 3 — Campanha de homologação P3 (manter abertos por enquanto)

A cadeia #15 → #23 → #24 → #25 → #26 → #28 → #29 → #30 → #31 → #33 → #34 → #35 → #36, mais o #32 (base `main`), guarda os pareceres, o laboratório Docker, os drivers e as evidências sanitizadas da homologação P3. Essa homologação continua com critérios em aberto ("P3/B5 preservados" no ATUAL). São cerca de 50 mil linhas, quase todas de documentação e laboratório de auditoria.

**Proposta:** não fechar nem fundir agora. Quando o responsável decidir encerrar ou suspender a P3, escolher entre (a) um PR só de documentação levando o essencial para `docs/auditorias/p3/` ou (b) fechar tudo como histórico, com este índice apontando as branches.

## Grupo 4 — Degraus da linha principal (fechar depois do merge da consolidação)

Os PRs #13, #19, #20, #21, #22, #27, #37 a #52 e #53 têm o conteúdo incluído no PR de consolidação. As bases deles não são o `main`, então o GitHub não os marca como incorporados sozinho. Depois do merge, fechar cada um com um comentário apontando o PR de consolidação.
