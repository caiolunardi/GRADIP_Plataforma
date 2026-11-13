# Rodada 020 — Remediação de evidência axe na P4 (13/11/2026)

**Branch:** `feat/p4-homologacao-ux-a11y-20261113`, PR #9 draft. **Base de produção:** `main@64ebe48558df3863e79a09dc87bac2cfc708ca95`, V3 institucional inalterada.

## Evidência que originou esta rodada

O responsável executou todos os comandos da P4 e entregou log PowerShell completo (5.591 linhas): 80/80 Node, 3/3 Vite, 13/13 smoke PASS; matriz 280 com 213 PASS e 67 FAIL; relatório local `reports/p4/RESUMO.md` gerado.

| Achado | Cenários | Causa / evidência |
|---|---:|---|
| P4-007 | 28 Grade (Aluno e Servidor) | `label-content-name-mismatch` nos botões: o `aria-label` omitia texto visível (código/unidade) |
| P4-008 | 14 Grade dark, já incluídos nos 28 | `color-contrast` nas badges `.gp-aula-natureza` |
| P4-009 | 11 Auditoria (8 +3) | Overflow global 320–480 em light/dark, mais `aud-deny` light >=768 com contraste insuficiente |
| P4-010 | 28 Fluxo (4 rotas ×7) | `color-contrast` em miniaturas `.wf-mini-lesson` light |

**Tratamento:** CSS pós-V3 e nome acessível derivado do texto do botão; nenhum token global, backend, snapshot ou algoritmo modificado. Adicionados 5 Node regressão +5 Playwright `@fix`. Primeiro ensaio isolado Node correctivo **5/5 PASS V8**, mas browser **PENDENTE**. Novos gates: **85 Node**, 3 builds, 5 `@fix`, **285 browser**, relatório atualizado. **Não afirmar 85/85 ou 285/285 antes do PowerShell.**

**Risco residual:** zoom real 200/400, NVDA/VoiceOver, autorização CFUX-015, monitoramento de CSS calculado em diferentes densidades; primeira suíte de 280 não é certificação WCAG.

**Comandos:** consultar `docs/frontend-p4/ROTEIRO_POWERSHELL.md`. Sem `wrangler deploy` e sem merge nesta rodada.

## Terceiro corte — F04 ainda reprovado e correção de grid intrínseco

No PowerShell, a revisão `1d12d2a` passou **85/85 Node** e **4/5 `@fix` Chromium**. F04 Auditoria em 320px/light mostrou 317px de overflow horizontal. As quatro regressões restantes (Grade Agenda/Semana/Calor e Fluxo) passaram no navegador real. Revisão dos CSS de Auditoria apontou `@media(max-width:1150px){.aud-columns{grid-template-columns:1fr}}`, cujo mínimo automático pode transmitir a largura da tabela 670px aos ancestrais, apesar do scroll interno.

Nova correção em `a11y-p4.css`: override específico de `.aud-columns` no breakpoint para `minmax(0,1fr)`, e `.aud-side` em 650px. `F04` cobre agora 320px/light e 480px/dark e inclui anexos JSON de ofensores caso persista. Node RN03 valida estrutura do CSS. **5/5 RN isolados V8**, sem reteste Node/Chromium após este commit. QA P4 permanece bloqueada; Workers V3 institucionais não foram alterados.

## Quarto corte — a hipótese de grid 1fr falhou no Chromium

Revisão `4452c63` executada por PowerShell do responsável: 85/85 Node PASS; Playwright `test:p4:fix` 4/5 PASS. F04 320px/light repetiu **317px overflow** mesmo com os overrides do grid na folha P4. Portanto o ajuste anterior não resolveu o defeito real. F04 gera um diagnóstico `auditoria-overflow-320-light*.json` com retângulos/classes dos elementos excedentes, mas só o resumo do terminal foi recebido. **Ação: analisar o JSON local antes de outra hipótese.** Não executar a bateria 285 até F04 verde, não tocar em produção.
