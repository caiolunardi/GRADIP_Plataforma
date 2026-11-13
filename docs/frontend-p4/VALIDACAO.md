# P4 — Evidências de execução e limites

## Atualização: primeira execução real e remediação dirigida (13/11/2026)

O responsável forneceu o **log completo do PowerShell**: `npm install --package-lock=false` com 0 vulnerabilidades reportadas; Chromium Playwright instalado; `npm test` **80/80 PASS**; três builds Vite (**3/3 PASS**); `test:p4:smoke` **13/13 PASS**; e `test:p4:all` **280 executados, 213 PASS e 67 FAIL**. `test:p4:report` gerou `reports/p4/RESUMO.md` (280/213/67). Não há falha de build, backend ou Cloudflare nesses logs.

**As 67 falhas se agrupam em quatro causas/regras:**
- **28 Grade** (14 Aluno + 14 Servidor): `label-content-name-mismatch` no botão da disciplina (todos os temas e larguras), com `color-contrast` adicional em 14 casos escuros.
- **11 Auditoria:** overflow global em 320–480px nos dois temas (8) e contraste do status `aud-deny` no tema claro em 768/1024/1440px (3).
- **28 fluxo colaborativo** (4 rotas × 7 larguras): `color-contrast` nas miniaturas `wf-mini-lesson` do tema claro.

**Correção proposta no PR #9, ainda sem prova de browser pós-correção:** remover `aria-label` conflitante dos botões `gp-aula`, preservando nome por texto visível; adicionar folha `src/design/a11y-p4.css` após a V3 com contraste específico por tema e grid minmax/scroll interno da Auditoria. Sem tocar tokens globais, algoritmos, dados do snapshot, backend, Worker ou produção. Cinco novos testes Node de regressão **5/5 PASS no V8 isolado** e cinco novos testes Playwright `@fix` **não executados**. Nova expectativa: **85 testes Node** e **285 casos Playwright** (266 matriz + 13 jornadas + 1 microbenchmark + 5 fixes). O reporter foi ajustado para o novo total. **P4 permanece NÃO HOMOLOGADA; retestar no Windows e triar qualquer achado residual.**


## Histórico: instrumentação inicial antes da primeira execução

## Ambiente de implementação

- Repositório: `caiolunardi/GRADIP_Plataforma` (privado).
- Baseline revisada: `main@64ebe48558df3863e79a09dc87bac2cfc708ca95`, contendo V3 já publicada no ambiente institucional.
- Branch P4: `feat/p4-homologacao-ux-a11y-20261113`. Nenhum deploy, merge ou modificação da conta Cloudflare.
- Método: leitura do código via GitHub, fontes LUX ratificadas e backlog P0 F4; V8 isolado para executar as **12 asserções** com mocks de Node/test e fonte GitHub.

## Prova isolada realizada

| Prova | Resultado | Limite |
|---|---|---|
| 12 casos P4 de contrato `tests/frontend/p4-contracts.test.mjs` | **12/12 PASS**, V8 com mocks | Não é Node real |
| Sintaxe isolada `src/main.js` e `src/pages/render.js` e helpers | Checagem V8 sem falhas | Não é Vite/browser |
| Código da matriz `tests/p4/matrix.spec.mjs` | 19 rotas × 7 × 2 = 266 **declarados** | Não executados |
| Jornadas `tests/p4/journeys.spec.mjs` | 13 **declaradas** | Não executadas |
| Benchmark sintético `performance.spec.mjs` | 1 **declarado** | Não executado |
| Total Node esperado sobre a branch | **80 declarados** | Sem log PowerShell desta branch |
| Total navegador esperado | **280 declarados** | Sem Chromium/axe rodados nesta sessão |

A fase de instrumentação inicial não tinha checkout privado com Chromium. **Posteriormente o usuário executou todos os comandos no PowerShell, com resultados reais documentados acima.** A remediação adicional ainda não foi submetida ao Chromium. A existência de código de teste não encerra um gate P4.

## Critério para completar este relatório depois

1. Executar `npm test` e builds 3/3 no Windows na branch P4; registrar SHA, versão Node e totais.
2. Instalar Chromium e executar `npm run test:p4:smoke`, depois `npm run test:p4:all` e `npm run test:p4:report`.
3. Registrar sumário completo de 280, resultado axe, falhas por rota e screenshot local quando necessário (com proteção de nomes pessoais).
4. Rodar roteiro manual 200/400, teclado/NVDA/VoiceOver e fazer triagem dos achados.
5. Se houver falhas, corrigir em novos commits da branch e repetir Node/Playwright; não fundir prematuramente.
6. Decidir o aceite humano e publicação em etapa independente, sem reconfigurar domínio institucional.

## Nota de proveniência e cuidado

O usuário aprovou a estética V3 e compartilhou screenshots desktop dos dois portais no host correto; isso não é evidência desta P4. O método Lunaris DEV não é alterado automaticamente. O resultado de P4 só pertence à homologação do **frontend demonstrativo**, não ao banco nem ao futuro sistema transacional.

## Abertura do PR

- PR #9: https://github.com/caiolunardi/GRADIP_Plataforma/pull/9.
- Branch: `feat/p4-homologacao-ux-a11y-20261113`.
- Base: `main@64ebe48558df3863e79a09dc87bac2cfc708ca95`.
- Status: draft/open, sem merge ou deploy. A matriz browser agora testa também Tab/Enter no skip-link e foco no conteúdo principal em cada uma das 266 combinações.
