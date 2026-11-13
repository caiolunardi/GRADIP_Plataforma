# P4 — Evidências de execução e limites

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

O ambiente desta atuação não disponibiliza o checkout privado com Vite/Playwright e dependências de runtime para executar Chromium. Logo, não existe resultado **browser PASS** nesta rodada. A existência de código de teste não encerra um gate P4.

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
