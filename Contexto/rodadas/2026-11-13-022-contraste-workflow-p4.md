# Rodada 022 — P4, remediação final de contraste do fluxo colaborativo

**Data local:** 13/11/2026 (America/Sao_Paulo); arquivo PowerShell gerado em 14/11 UTC. **Branch:** `feat/p4-homologacao-ux-a11y-20261113`; **PR:** #9 draft. **Produção:** V3 `*.gradip-usp.workers.dev` intocada.

## Evidências do último relatório real

- `npm test`: **85/85 PASS**.
- `npm run test:p4:fix`: **5/5 PASS**, incluindo F04 320/light e 480/dark.
- Builds Vite Aluno, Servidores, Laboratório: **3/3 PASS, 45 módulos transformados cada**.
- `npm run test:p4:all`: **285 executados, 258 PASS / 27 FAIL**.
- `npm run test:p4:report`: `reports/p4/RESUMO.md` gerado (258/285); resultado local ignorado no Git.
- **27 FAIL exclusivamente `axe color-contrast`** em tema **light**: fluxo-grade 6, fluxo-grade-docente 7, fluxo-grade-revisao 7, fluxo-grade-consolidacao 7. `dark`, Auditoria, Grade e outras rotas passaram.
- Seletores do axe: `.wf-type.wf-obrigatoria`, `.wf-type.wf-eletiva`, `.wf-type.wf-livre`, `.wf-chip.wf-chip-info`. Houve 320px light aprovado em `fluxo-grade`, mas não nos demais três módulos.

## Correção proposta em branch, não publicada

`src/design/a11y-p4.css`: quatro ajustes de texto exclusivamente para `:root:not([data-theme="dark"]) .app-shell[data-design-system="v3"] .wf-page`, com cores:
- Obrigatória: `#095f3a`
- Eletiva: `#185799`
- Livre: `#8e276b`
- Chip informativo: `#184f87`

Backgrounds transparentes coloridos e indicadores originais mantidos. Esta rodada não altera Grade, fluxo de tramitação, dados, backend, autenticação, domínio ou deploy.

`tests/frontend/p4-a11y-regressions.test.mjs`: RN06 acrescentado com verificação seletor + cálculo de contraste em fundos translucidos de referência (incluindo duas camadas de tinta); RN01–RN06 **6/6 PASS no V8 isolado com mocks**, não em Node real.

`tests/p4/a11y-fix.spec.mjs`: F06 percorre quatro etapas do fluxo em 360/1440px no tema claro, executando axe em oito estados. O teste é um caso Playwright e não aumenta os 266 casos da matriz. `scripts/p4-report.mjs` atualizado para exigir **266 + 13 + 1 + 6 = 286 casos**, e `npm test` deve passar agora **86 casos**.

## Pendências e gates

1. Atualizar branch e executar `npm test` 86 e três builds em Windows.
2. Rodar `npx playwright test -c playwright.p4.config.mjs --grep P4-F06 --reporter=list`, e então `npm run test:p4:fix` (6).
3. Executar `npm run test:p4:all` (**286**) apenas após os seis `@fix` passarem, `npm run test:p4:report` e registrar os números reais.
4. Tratar qualquer falha real, não declarar conformidade WCAG somente por axe, manter zoom/AT/manuais e CFUX-015 abertos.
5. Não mergear ou publicar P4 sem novo aceite humano. Os Workers institucionais continuam na V3 aprovada.

