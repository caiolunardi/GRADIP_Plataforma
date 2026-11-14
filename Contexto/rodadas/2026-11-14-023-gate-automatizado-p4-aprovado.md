# Rodada 023 — P4: homologação automatizada integralmente aprovada

**Data do arquivo de evidências:** 14/11/2026, horário de São Paulo. **Origem:** log PowerShell compartilhado pelo responsável, `Texto colado(20261114-014728).txt` (arquivo original não versionado). **Branch:** `feat/p4-homologacao-ux-a11y-20261113` (PR #9 draft). **SHA do código efetivamente testado:** `d5465e350c7f3c1bef5c09d43f0f4dedb6e7c779`.

## Resultados verificáveis do log

| Comando / Gate | Executado | Passou | Falhou | Nota |
|---|---:|---:|---:|---|
| `npm test` Node | 86 | 86 | 0 | Inclui RN06 de contraste |
| `npx playwright test -c playwright.p4.config.mjs --grep P4-F06 --reporter=list` | 1 | 1 | 0 | 4 rotas workflow em 360 e 1440px/light internamente |
| Builds Vite Aluno, Servidores e Laboratório | 3 | 3 | 0 | Cada build transforma 45 módulos |
| `npm run test:p4:fix` | 6 | 6 | 0 | F01–F06 |
| `npm run test:p4:all` | 286 | **286** | **0** | 6,4 minutos, Chromium local |
| `npm run test:p4:report` | 1 | 1 | 0 | `reports/p4/RESUMO.md` 286 casos, 286 pass, 0 pendentes |

### Cobertura

- **266/266** matriz: 19 rotas de usuário × 7 larguras [320, 360, 390, 480, 768, 1024, 1440] × 2 temas [light, dark]; inclui axe WCAG A/AA, h1, skip link, overflow global e erros JS.
- **13/13** jornadas sintéticas: foco, modal, formulário, navegação SPA, abas, pesquisa, temas, Grade e Auditoria.
- **6/6** regressões dirigidas: Grade Agenda/Semana/Calor, Auditoria 320/480, workflow miniaturas e tipos/chips.
- **1/1** benchmark de DOM gerado artificialmente: **não mede** o algoritmo real da Grade ou Core Web Vitals em campo.

### Evolução dos achados

- 1ª matriz: 280 execuções; **213 PASS / 67 FAIL**.
- 2ª matriz: 285 execuções; **258 PASS / 27 FAIL**.
- 3ª matriz: 286 execuções; **286 PASS / 0 FAIL**.
- Correções governadas por `P4-007`–`P4-011`: nomes acessíveis das aulas, contraste dark da Grade, overflow horizontal da tabela da Auditoria, contraste de miniaturas e chips do fluxo. Todas passaram na cobertura automatizada declarada; não se afirma ausência universal de bugs.

### Evidências, limites e governança

- Código efetivamente testado: `d5465e3`. Este registro posterior é **apenas documental**; não altera frontend/testes. Caso o código mude, testar a nova revisão.
- Artefatos detalhados: `reports/p4/results.json`, `reports/p4/RESUMO.md`, `reports/p4/html` e traces permanecem **locais** e `.gitignore` evita publicação involuntária; não inserir dados de docentes/snapshot reais no Git.
- **Não homologado integralmente:** zoom real 200/400, espaçamento de texto, teclado físico, VoiceOver/Safari ou NVDA/Firefox quando disponíveis, revisão visual e de usabilidade por usuários representativos, CWV reais, backend e fluxos acadêmicos transacionais.
- **CFUX-015 permanece aberto:** qualquer divulgação institucional do snapshot 2027/1 requer autorização/gate específico.
- **PR #9 continua draft, sem merge. Não houve deploy da P4.** Os Workers V3 institucionalmente publicados permanecem no estado anterior.

**Veredito:** `P4_AUTOMATIZADA_APROVADA` / `P4_INTEGRAL_CONDICIONADA`.

**Próximas ações:** executar `docs/frontend-p4/CHECKLIST_MANUAL_PRE_RELEASE.md`, registrar evidência sem dados pessoais e obter decisão explícita sobre CFUX-015, PR/rollout.

