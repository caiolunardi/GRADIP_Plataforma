# P5 — Confronto do plano original com a execução P1–P4

## Linha do tempo e alcance

| Fonte/prova | O que demonstrou | Limite |
|---|---|---|
| P0: PRs #2/#3 e parecer consolidado em branch | 36 CFUX e planos F1–F5; diagnósticos misturam observação direta, cenários condicionais e relatos de browser | P0 consolidada permanece proposta; nunca foi lei universal |
| P1 — fundação | render seguro, ciclo SPA, contratos comuns, recuperação/erros | Não certifica operação real |
| P2 — componentes | Dialog, Tabs/Toggle, Fields, TableScroll, Toast, EmptyState, DirtyGuard | Não garante todos consumidores sem matriz de composição |
| P3/P3.5 — páginas e identidade | revisão das 19 rotas + arquétipos visuais V3 | Alterações visuais não homologam dados/negócio |
| P4 — Playwright/axe | 86/86 Node + 266 matrizes + 13 jornadas + 6 fixes + 1 benchmark DOM = 286/286; 3 builds | Chromium local, axe parcial, benchmark DOM sintético |
| P4 — aceite manual e merge | rodadas 1/2 aprovadas em bloco, snapshot declarado autorizado, PR #9 integrado | Não há prova granular de AT nem novo deploy da P4 |
| P5 — método | classificar 36 CFUX e propor receitas/normas | Não reexecuta P4 e não ratifica padrões sozinho |

## Lições técnicas que justificam receitas e negativos

1. **Foco pós-DOM:** `src/ui/interaction-recovery.js` devolve foco após remoção e navegação de etapa, com testes de ausência de destino e movimento reduzido; RC-02 leva contrato, não o código exato.
2. **Modal acessível:** `src/ui/dialog.js` trata foco, inércia e scroll; RC-03 exige também teste AT de operações relevantes — ausente na evidência granular da P4.
3. **HTML hostil:** `src/ui/escape.js` limita suas próprias garantias a texto/atributos HTML; RC-01 preserva a fronteira de URL/CSS/JS.
4. **Reflow real:** a Auditoria tinha viewport 320px mas documento 637px; isolamento real mostrou tabela contribuinte (317px), não menu. `contain:layout paint` resolveu F04 no Chromium; RC-07 exige descobrir causa antes de CSS genérico.
5. **Escopo insuficiente:** F05 (miniaturas em 320px) passou, mas 27 falhas surgiram em outros selos das quatro telas de workflow no tema claro; F06+matriz corrigiram. RC-10/12 exigem testar consumidores e variantes.
6. **Build não é entrega:** `git merge` P4 fechou PR #9 e gravou ``main@32edc2e`; nenhum Worker Cloudflare recebeu P4 por esse ato. RC-09 exige proveniência do artefato servido.
7. **Evidência sem extrapolação:** matriz 266 de axe não é 266 critérios WCAG; microbenchmark 5000 de DOM sintético não é benchmark do algoritmo acadêmico. RC-12 governa alegações.

## Avaliação de gaps atuais do próprio produto (não corrigidos nesta P5)

| Assunto | Situação observada | Tratamento fora da P5 |
|---|---|---|
| CFUX-014: segurança de headers HTTP | Foto datada em P0; sem nova medição do servidor nesta P5 | Gate de release/deploy independente |
| CFUX-018: lockfile e SHA publicado | P4 registrou lacuna; builds passaram, mas não provam instalação determinística | Remediação técnica de build em PR próprio, se priorizada |
| CFUX-017/033: performance | Sem degradação real demonstrada; P4 benchmark sintético | Medição real no contexto do produto |
| CFUX-036: CSS em cascata | Dívida técnica localizada, sem falha atual automática | Refatorar só com testes visuais e necessidade |
| Uso de NVDA/VoiceOver | Aceite manual agrupado, sem log individual de AT | Prova dirigida quando alegação formal a exigir |
| Dados acadêmicos 2027/1 | Autorização declarada pelo responsável | Documento institucional externo se política local exigir |
| Frontend nos Workers | P4 integrada Git, **não** implantada | Deploy exige mandato separado |

## O que a P5 não toca

`src/`, ``tests/p4`, `package.json`, `wrangler*.jsonc`, Cloudflare, login, Apps Script e dados do domínio. A metodologia é central; só o dossiê aplicado ao GRADIP pertence ao produto. Plano bancário/parecer Claude permanece inteiramente fora do mandato.
