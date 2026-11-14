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

## Instrumentação F04 — diagnóstico diretamente no PowerShell (13/11/2026)

O responsável executou o comando de busca `Get-ChildItem .\\reports\\p4\\artifacts -Recurse -File -Filter '*auditoria-overflow-320-light*.json'` e recebeu **nenhuma linha**: o caminho/padrão não localizou o anexo de `testInfo.attach`. Isso **não é evidência de inexistência de overflow**. O último teste F04 no Chromium continuou com **317px** de overflow (viewport 320px/light), enquanto RN 85/85 e F01/F02/F03/F05 passaram.

Para eliminar dependência da estrutura interna dos anexos Playwright, o próprio `tests/p4/a11y-fix.spec.mjs` foi instrumentado para imprimir em `console.error` um JSON `P4-F04 DIAGNOSTICO DOM` se `excess>2`, contendo `html/body/app-shell/app-main/content/content-body/aud-screen/aud-columns/aud-main/aud-panel/aud-table-wrap/aud-table/aud-side/topbar/sidebar` com largura e CSS computado, além dos ofensores DOM. O anexo também permanece. **Nenhum CSS adicional foi alterado; o diagnóstico precisa rodar no Windows.**

Próximo comando após `git fetch origin` e `git merge --ff-only origin/feat/p4-homologacao-ux-a11y-20261113`: `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list`. Copiar o bloco `P4-F04 DIAGNOSTICO DOM` do terminal. P4/PR #9 permanecem sem merge/deploy; não executar 285 antes de correção fundamentada.


## F04 — inspeção real do DOM e teste de isolamento (13/11/2026, horário local de São Paulo; anexo 14/11 01:03 UTC)

**Novo log do responsável:** no viewport **320px/light**, `html.scrollWidth=637`, `html.clientWidth=320`, `body.scrollWidth=320`; excesso global **317px**. Porém `.app-shell` e `.app-main` medem 320px, `.content-body` e `.aud-screen` medem 288px, `.aud-columns` e `.aud-main` têm track computado de 288px. A `.aud-table-wrap` mede 250px, tem `scrollWidth=670` e `overflow-x:auto`; a tabela (670px) está dentro dessa região rolável. **Isto refuta a tabela/grid como fonte comprovada do problema global.**

A listagem de elementos por `getBoundingClientRect().right` destacou `DETAILS.nav-section` com `right=1118` e outros componentes da sidebar horizontal. **A posição offscreen de descendentes de uma lista rolável pode ser normal**; não demonstra sozinha que esse componente aumentou `html.scrollWidth`. Não confundir “offender por retângulo” com “causa de overflow do documento”.

**Instrumentação incremental no F04 (branch PR #9, sem alterar CSS):** `tests/p4/a11y-fix.spec.mjs` mede o `root.scrollWidth` após ocultar temporariamente, um a um, `.sidebar-nav`, `.nav-section`, `.sidebar`, `.topbar`, `.content-body`, `.aud-screen`, `.aud-table-wrap`, `.aud-table`, `.aud-side`, `.skip-link`, `#toast` e `.footer`; restaura `style.cssText` em `finally`. O terminal inclui `isolation.probes[].reduction` e `rootWidthWithout` no `P4-F04 DIAGNOSTICO DOM` se o excesso persistir. Aguardando resultado real. Retestar apenas F04, sem merge/deploy ou matriz completa.


## P4/F04 — evidência de isolamento diferencia tabela de navegação (13/11/2026 local, 14/11 UTC)

**Novo log Playwright do responsável na revisão `8da8656`:** 320px/light, `html.scrollWidth=637`, `documentElement.clientWidth=320`, `body.scrollWidth=320`. O isolamento seletivo mostrou **redução de 317 px (637→320)** ao ocultar `.content-body`, `.aud-screen`, `.aud-table-wrap` ou `.aud-table`; **redução zero** ao ocultar `.sidebar-nav`, `.nav-section`, `.sidebar`, `.topbar`, `.aud-side`, `#toast`, `.skip-link` ou `.footer`. Portanto, **a tabela/contêiner é a origem causal medida do scrollWidth global**, enquanto os itens do menu encontrados pelo simples `right>viewport` eram falsos candidatos (rolagem própria de menu).

**Correção candidata em branch P4, sem prova Chromium pós-alteração:** `src/design/a11y-p4.css` adiciona `contain:layout paint` **somente** a `.aud-table-wrap` com `overflow-x:auto` preservado; destina-se a impedir que conteúdo interno de largura 670px contribua ao scroll do documento, sem ocultar overflow global nem cortar a tabela. `P4-F04` também mede `window.scrollX` após tentar rolar horizontalmente, restaura a posição, mantém asserções de `scrollWidth`, rolagem interna e axe, e registra diagnóstico em erro. `RN03` reforçado para exigir containment local. **Candidato técnico sujeito a 85 Node / F04 / 5 fixes / 285 browser reais; não afirmar PASS antes de execução.**

**Reteste mínimo:** atualizar branch, `npm test`, `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list`; se verde, `npm run test:p4:fix`, três builds, `npm run test:p4:all` + `npm run test:p4:report`. PR #9 continua draft e Cloudflare V3 institucional intocada.

