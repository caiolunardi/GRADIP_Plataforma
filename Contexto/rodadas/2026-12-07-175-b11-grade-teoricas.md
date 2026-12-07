# Rodada 175 — B11, grade horária das teóricas (implementação candidata)

07/12/2026, Brasília. Feita pelo Claude a pedido do responsável ("enquanto eu testo isso, você já pode implementar todo aquele mandato da grade"), depois de ele declarar fechadas as regras de negócio e os contratos das teóricas (06/12, 23h13) e da auditoria da rodada 174.

Base: `main` em `7accc85`, com o guia `docs/grade-horaria/FLUXO_E_CONTRATOS_GRADE_HORARIA.md` (branch `docs/grade-horaria-fluxo-contratos`, com o #84) incorporado por merge. Branch `claude/grade-horaria-teoricas-20261207`.

Entregue:

- Migration 0070 (`gh_ciclos`, `gh_turmas`, `gh_ministrantes`, `gh_entregas`, `gh_avais`, 11 operações `GH.*`), aditiva, no `-AtualizarPortais`.
- Worker: papéis docente, secretaria e Graduação com autorização por menu, pessoa e objeto no batch; concorrência otimista na ficha; envio revalidado no servidor contra o que a secretaria viu.
- Regras puras comuns à tela e ao Worker (`shared/grade-horaria/regras.mjs`): janelas, segunda reservada, conflito por encontro só com obrigatória do Psicólogo do mesmo semestre ideal, soma dos créditos-aula, pendências, 470, sugestões.
- Telas no portal da equipe (`fluxo-grade-docente`, `fluxo-grade`, `fluxo-grade-consolidacao`), com grade visual e aviso sem apagar o que foi digitado.

Testes no container: banco `tests/banco/p4_gh.test.mjs` 9/9, regras e telas `tests/frontend/grade-horaria.test.mjs` 8/8, jornada no Chromium `laboratorio/pessoas-reais/grade.browser.test.mjs` 1/1. Mapa decisão → código → teste e escolhas técnicas a confirmar em [IMPLEMENTACAO_TEORICAS.md](../../docs/grade-horaria/IMPLEMENTACAO_TEORICAS.md).

Nenhuma publicação, migration remota, clasp ou dado real. Práticas, e-mails, consulta do aluno à grade nova e os pontos menores em aberto ficam fora.

## Ajustes pelas respostas do responsável (07/12/2026, 10h38)

- "Ver como" do mestre nas telas do docente e da secretaria (`como` nas 7 operações do papel; `VER_COMO_SO_MESTRE` e escopo da pessoa escolhida no batch; autoria fica com o mestre).
- Obrigatórias: horário e 70 vagas de Psicologia da Graduação; docente/secretaria oferecem vagas aos demais públicos.
- Vagas de livres USP, intercambistas e 60+ opcionais; aviso acima de 75 alunos, sem limite.
- Prazo com dia e hora (`AAAA-MM-DDTHH:MM`, São Paulo).
- Conflito causado por mudança posterior da obrigatória: aviso, não pendência (`CONFLITO_APOS_MUDANCA` para a Graduação).
- "Conferência e ratificação" fora do menu conectado.
- Testes: `p4_gh` 9/9, frontend 8/8, Chromium 1/1 (com o "ver como"), `npm test` 207/207.

## Grade a partir da anterior e histórico (07/12/2026, 12h)

Decisão do responsável: a primeira grade vem da Estrutura; as seguintes partem do que foi ministrado na grade anterior do mesmo semestre; antes de liberar a Graduação ajusta (ministrantes, vagas, inclui outras da Estrutura); a grade 2026/2 entra como histórico pela tela. Branch `claude/grade-historico-20261207` sobre o PR #87, migration 0071 (`gh_ciclos.historico`, `GH.TURMA.INCLUIR`).
