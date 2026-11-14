# P4 — Evidências de execução e limites

## P4 — Gate automatizado APROVADO: 86/86 Node, 286/286 Playwright (14/11/2026, São Paulo)

**Última evidência real do responsável (PowerShell, checkout de código `d5465e3`):** `git fetch` e `git merge --ff-only` avançaram `6ed253e→d5465e3`; `npm test` **86/86 PASS, 0 FAIL**; `P4-F06` específico **1/1 PASS**, cobrindo internamente 4 rotas de fluxo × 360/1440px/light; builds Vite `aluno`, `servidores`, `laboratorio` **3/3 PASS, 45 módulos cada**; `npm run test:p4:fix` **6/6 PASS**; `npm run test:p4:all` **286/286 PASS (6,4 minutos)**; `npm run test:p4:report` gerou `reports/p4/RESUMO.md` **286 casos, 286 PASS, 0 pendentes**.

**Cobertura declarada:** matriz **266/266** (19 rotas × 7 larguras × 2 temas, Playwright + axe WCAG A/AA, foco/skip link, ausência de overflow global, erros JS); jornadas sintéticas **13/13**; regressões direcionadas **6/6**; benchmark DOM artificial **1/1**. **P4-007/008/009/010/011: regressões automatizadas resolvidas nas condições efetivamente testadas.** Não é certificação WCAG, nem prova da infraestrutura acadêmica real ou desempenho de Grade com milhares de disciplinas.

**Status de governança:** homologação **automatizada APROVADA**; homologação **integral de UX ainda CONDICIONADA** a testes manuais de zoom real 200%/400%, teclado físico, leitores de tela (NVDA/Firefox; VoiceOver/Safari se disponível), espaçamento de texto, toque e revisão humana dos portais, além de decisão CFUX-015 sobre divulgação do snapshot 2027/1. Não publicar nem mergear sem autorização humana explícita; PR #9 permanece draft e Cloudflare institucional mantém a V3 anterior. O relatório Playwright e anexos são locais e ignorados pelo Git; o log foi transcrito nesta rodada sem screenshots nem dados acadêmicos.

**Próximo documento operacional:** `docs/frontend-p4/CHECKLIST_MANUAL_PRE_RELEASE.md`. Evidência formal: `Contexto/rodadas/2026-11-14-023-gate-automatizado-p4-aprovado.md`. Os blocos antigos neste repositório registram estágios intermediários e não substituem este estado vigente.



## P4 — terceira matriz real: 258/285 PASS, 27 contrastes pendentes no fluxo (13/11/2026, São Paulo)

**Evidência humana, PowerShell na revisão de código `6ed253e`** (a atualização posterior `6559fe0` é apenas documental): `npm test` **85/85 PASS**; `npm run test:p4:fix` **5/5 PASS**; builds Vite Aluno, Servidores e Laboratório **3/3 PASS**, **45 módulos** cada; `npm run test:p4:all` **285 executados, 258 PASS, 27 FAIL**; `test:p4:report` gerou `reports/p4/RESUMO.md` local com os mesmos totais. As falhas não eram nos testes de roteamento, foco, Grade pública, reflow da Auditoria ou tema escuro.

**Achado P4-011 confirmado:** somente `color-contrast` (axe, impacto `serious`) nos **quatro módulos do fluxo colaborativo**, exclusivamente no tema claro: `fluxo-grade` **6/7** viewports (360–1440px; 320px passou), `fluxo-grade-docente` **7/7**, `fluxo-grade-revisao` **7/7**, `fluxo-grade-consolidacao` **7/7**. Elementos apontados: `.wf-type.wf-obrigatoria/.wf-eletiva/.wf-livre` e `.wf-chip.wf-chip-info`. A correção de rótulos `.wf-mini-lesson` da rodada anterior não abrange essas classes; por isso o F05 de 320px passou, mas a matriz ampla falhou.

**Correção candidata já na branch do PR #9, NÃO TESTADA EM CHROMIUM:** `src/design/a11y-p4.css` acrescenta estilos escopados apenas ao tema claro e ao Design System V3 para esses quatro rótulos, com texto `#095f3a/#185799/#8e276b/#184f87`, preservando fundo, bordas, tokens de marca, funções e dark. Acrescentado Node `P4-RN06` e browser `P4-F06` (oito verificações axe nas quatro rotas em 360/1440px). **RN01–RN06: 6/6 PASS apenas em V8 isolado com mocks**, não equivale a `npm test` real. Reporter ajustado para **86 casos Node esperados** e **286 casos Chromium esperados** (266 matriz + 13 jornadas + 1 benchmark sintético + 6 regressões).

**Gate imediato:** atualizar branch; `npm test` (86), três builds, `npx playwright test -c playwright.p4.config.mjs --grep P4-F06 --reporter=list` (1 teste, 8 combinações axe) e `npm run test:p4:fix` (6). Só se verde, `npm run test:p4:all` (286) e `npm run test:p4:report`; sem suprimir axe. **P4 ainda NÃO HOMOLOGADA. PR #9 draft, nenhum merge/deploy; dois Workers V3 institucionais inalterados.** Continuam independentes testes manuais (zoom 200/400, teclado, NVDA/VoiceOver) e governança CFUX-015.



## STATUS MAIS RECENTE — F04 PASS no Chromium institucionalmente isolado (13/11/2026)

**Prova enviada pelo responsável, executada localmente em `feat/p4-homologacao-ux-a11y-20261113@6ed253e`:** `git fetch` + `git merge --ff-only` avançaram corretamente para `6ed253e`; `npm test` terminou **85/85 PASS, 0 FAIL**; `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list` terminou **1/1 PASS** em Chromium. O F04 percorre internamente **320px/light** e **480px/dark**, medindo largura global, rolagem real de `window.scrollX`, scroll interno da tabela e axe WCAG A/AA. A correção `contain:layout paint` em `.aud-table-wrap` foi confirmada por essa prova direcionada. Não há novo build nem bateria completa nesta evidência.

**Situação da P4:** o bloqueio F04 está resolvido **no cenário dirigido**, porém **não homologar ainda a P4 completa**. Próximos gates: `npm run test:p4:fix` (5/5), três builds Vite, `npm run test:p4:all` (285 casos esperados: 266 matriz/axe + 13 jornadas + 1 benchmark sintético + 5 fixes) e `npm run test:p4:report` (gerar `reports/p4/RESUMO.md` após a execução final). Falhas eventuais exigem triagem, não supressão. Depois, revisão manual de zoom 200/400, teclado e NVDA/VoiceOver quando disponíveis, e governança CFUX-015. PR #9 permanece **draft**, **sem merge/deploy**. Workers V3 da conta institucional não foram alterados.



## P4/F04 — evidência de isolamento diferencia tabela de navegação (13/11/2026 local, 14/11 UTC)

**Novo log Playwright do responsável na revisão `8da8656`:** 320px/light, `html.scrollWidth=637`, `documentElement.clientWidth=320`, `body.scrollWidth=320`. O isolamento seletivo mostrou **redução de 317 px (637→320)** ao ocultar `.content-body`, `.aud-screen`, `.aud-table-wrap` ou `.aud-table`; **redução zero** ao ocultar `.sidebar-nav`, `.nav-section`, `.sidebar`, `.topbar`, `.aud-side`, `#toast`, `.skip-link` ou `.footer`. Portanto, **a tabela/contêiner é a origem causal medida do scrollWidth global**, enquanto os itens do menu encontrados pelo simples `right>viewport` eram falsos candidatos (rolagem própria de menu).

**Correção candidata em branch P4, sem prova Chromium pós-alteração:** `src/design/a11y-p4.css` adiciona `contain:layout paint` **somente** a `.aud-table-wrap` com `overflow-x:auto` preservado; destina-se a impedir que conteúdo interno de largura 670px contribua ao scroll do documento, sem ocultar overflow global nem cortar a tabela. `P4-F04` também mede `window.scrollX` após tentar rolar horizontalmente, restaura a posição, mantém asserções de `scrollWidth`, rolagem interna e axe, e registra diagnóstico em erro. `RN03` reforçado para exigir containment local. **Candidato técnico sujeito a 85 Node / F04 / 5 fixes / 285 browser reais; não afirmar PASS antes de execução.**

**Reteste mínimo:** atualizar branch, `npm test`, `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list`; se verde, `npm run test:p4:fix`, três builds, `npm run test:p4:all` + `npm run test:p4:report`. PR #9 continua draft e Cloudflare V3 institucional intocada.


## F04 — inspeção real do DOM e teste de isolamento (13/11/2026, horário local de São Paulo; anexo 14/11 01:03 UTC)

**Novo log do responsável:** no viewport **320px/light**, `html.scrollWidth=637`, `html.clientWidth=320`, `body.scrollWidth=320`; excesso global **317px**. Porém `.app-shell` e `.app-main` medem 320px, `.content-body` e `.aud-screen` medem 288px, `.aud-columns` e `.aud-main` têm track computado de 288px. A `.aud-table-wrap` mede 250px, tem `scrollWidth=670` e `overflow-x:auto`; a tabela (670px) está dentro dessa região rolável. **Isto refuta a tabela/grid como fonte comprovada do problema global.**

A listagem de elementos por `getBoundingClientRect().right` destacou `DETAILS.nav-section` com `right=1118` e outros componentes da sidebar horizontal. **A posição offscreen de descendentes de uma lista rolável pode ser normal**; não demonstra sozinha que esse componente aumentou `html.scrollWidth`. Não confundir “offender por retângulo” com “causa de overflow do documento”.

**Instrumentação incremental no F04 (branch PR #9, sem alterar CSS):** `tests/p4/a11y-fix.spec.mjs` mede o `root.scrollWidth` após ocultar temporariamente, um a um, `.sidebar-nav`, `.nav-section`, `.sidebar`, `.topbar`, `.content-body`, `.aud-screen`, `.aud-table-wrap`, `.aud-table`, `.aud-side`, `.skip-link`, `#toast` e `.footer`; restaura `style.cssText` em `finally`. O terminal inclui `isolation.probes[].reduction` e `rootWidthWithout` no `P4-F04 DIAGNOSTICO DOM` se o excesso persistir. Aguardando resultado real. Retestar apenas F04, sem merge/deploy ou matriz completa.


## Instrumentação F04 — diagnóstico diretamente no PowerShell (13/11/2026)

O responsável executou o comando de busca `Get-ChildItem .\\reports\\p4\\artifacts -Recurse -File -Filter '*auditoria-overflow-320-light*.json'` e recebeu **nenhuma linha**: o caminho/padrão não localizou o anexo de `testInfo.attach`. Isso **não é evidência de inexistência de overflow**. O último teste F04 no Chromium continuou com **317px** de overflow (viewport 320px/light), enquanto RN 85/85 e F01/F02/F03/F05 passaram.

Para eliminar dependência da estrutura interna dos anexos Playwright, o próprio `tests/p4/a11y-fix.spec.mjs` foi instrumentado para imprimir em `console.error` um JSON `P4-F04 DIAGNOSTICO DOM` se `excess>2`, contendo `html/body/app-shell/app-main/content/content-body/aud-screen/aud-columns/aud-main/aud-panel/aud-table-wrap/aud-table/aud-side/topbar/sidebar` com largura e CSS computado, além dos ofensores DOM. O anexo também permanece. **Nenhum CSS adicional foi alterado; o diagnóstico precisa rodar no Windows.**

Próximo comando após `git fetch origin` e `git merge --ff-only origin/feat/p4-homologacao-ux-a11y-20261113`: `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list`. Copiar o bloco `P4-F04 DIAGNOSTICO DOM` do terminal. P4/PR #9 permanecem sem merge/deploy; não executar 285 antes de correção fundamentada.


## P4 — Reteste 4452c63 mantém F04 pendente (13/11/2026)

**Log PowerShell comprovado:** branch atualizada `1d12d2a → 4452c63`; `npm test` **85 PASS / 0 FAIL**; `npm run test:p4:fix` **4 PASS / 1 FAIL**. Passaram F01 (Grade agenda/dark), F02 (Grade semana/modal/light), F03 (Calor/dark) e F05 (Fluxo colaborativo/light). **F04 (Auditoria 320px/light) continua com overflow global de 317 CSS px** (limite 2px). A alteração em `.aud-columns` com `minmax(0,1fr)` e `.aud-side` não resolveu o caso; **hipótese de causa anterior não confirmada**, não repetir tentativa sem diagnóstico. F04 agora gera anexo Playwright `auditoria-overflow-320-light*.json` com os elementos que ultrapassam a viewport, em `reports/p4/artifacts/` no PC do responsável. Esse arquivo **ainda não foi enviado/analisado**.

**Próxima ação sem deploy:** pedir somente o JSON do último teste, com `Get-ChildItem .\reports\p4\artifacts -Recurse -File -Filter '*auditoria-overflow-320-light*.json' | Sort-Object LastWriteTime -Descending | Select-Object -First 1 | ForEach-Object { Get-Content -LiteralPath $_.FullName -Raw -Encoding UTF8 }`. Analisar `right,width,classes,scrollWidth,clientWidth` dos elementos excedentes, seus ancestrais e tamanho do contêiner; então propor a correção mínima. **Não executar os 285 testes completos enquanto F04 não passar.** Produção Cloudflare V3 permanece intacta; PR #9 continua draft.


## P4 — Segundo reteste: 85/85 Node, 4/5 fix; Auditoria ainda com overflow (13/11/2026)

**Evidência do PowerShell enviada pelo responsável:** `git merge --ff-only origin/feat/p4-homologacao-ux-a11y-20261113` avançou de `fb3db34` para `1d12d2a` após falha transitória do `git pull` por conexão `github.com:443`. `npm install --package-lock=false` terminou; `npm test` confirmou **85/85 PASS**. O `npm run test:p4:fix` executou 5 testes Playwright: **4 PASS (F01 Agenda/dark, F02 Semana/modal, F03 Calor/dark, F05 Fluxo/light), 1 FAIL (F04 Auditoria 320px/light)**. Medição F04: `Math.max(documentWidth,bodyWidth)-viewportWidth = 317px`, limite permitido 2px. Logo, **P4 continua não homologada**, ainda que as outras quatro correções tenham evidência no Chromium. Os três builds executados antes da atualização pertencem ao checkout anterior; devem ser refeitos na revisão corretiva.

**Correção incremental, ainda pendente de Chromium real:** novo CSS escopado `@media(max-width:1150px)` força `.aud-columns {grid-template-columns:minmax(0,1fr)}` em vez de `1fr` legado, eliminando o mínimo intrínseco que pode preservar a largura da tabela de 670px. Em 650px, `.aud-side` também usa `minmax(0,1fr)`. Preserva as duas colunas desktop, scroll interno `.aud-table-wrap`, sem `overflow-x:hidden` no body. `P4-F04` agora verifica 320px/light e 480px/dark e anexa diagnóstico dos elementos que ultrapassam a viewport caso falhe. Regressão Node RN03 expandida: **5/5 V8 isolado com mocks**; não é prova Node nem browser desta revisão.

**Gates atualizados:** `npm test` (85 previstos), 3 builds, `npm run test:p4:fix` (5 previstos); somente após sucesso, `npm run test:p4:all` (285), `npm run test:p4:report`. Nada mergeado ou publicado; Cloudflare mantém versões V3 anteriores no domínio institucional.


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
