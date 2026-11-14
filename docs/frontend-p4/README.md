# GRADIP — P4 | Homologação da experiência demonstrativa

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



## Atualização: primeira execução real e remediação dirigida (13/11/2026)

O responsável forneceu o **log completo do PowerShell**: `npm install --package-lock=false` com 0 vulnerabilidades reportadas; Chromium Playwright instalado; `npm test` **80/80 PASS**; três builds Vite (**3/3 PASS**); `test:p4:smoke` **13/13 PASS**; e `test:p4:all` **280 executados, 213 PASS e 67 FAIL**. `test:p4:report` gerou `reports/p4/RESUMO.md` (280/213/67). Não há falha de build, backend ou Cloudflare nesses logs.

**As 67 falhas se agrupam em quatro causas/regras:**
- **28 Grade** (14 Aluno + 14 Servidor): `label-content-name-mismatch` no botão da disciplina (todos os temas e larguras), com `color-contrast` adicional em 14 casos escuros.
- **11 Auditoria:** overflow global em 320–480px nos dois temas (8) e contraste do status `aud-deny` no tema claro em 768/1024/1440px (3).
- **28 fluxo colaborativo** (4 rotas × 7 larguras): `color-contrast` nas miniaturas `wf-mini-lesson` do tema claro.

**Correção proposta no PR #9, ainda sem prova de browser pós-correção:** remover `aria-label` conflitante dos botões `gp-aula`, preservando nome por texto visível; adicionar folha `src/design/a11y-p4.css` após a V3 com contraste específico por tema e grid minmax/scroll interno da Auditoria. Sem tocar tokens globais, algoritmos, dados do snapshot, backend, Worker ou produção. Cinco novos testes Node de regressão **5/5 PASS no V8 isolado** e cinco novos testes Playwright `@fix` **não executados**. Nova expectativa: **85 testes Node** e **285 casos Playwright** (266 matriz + 13 jornadas + 1 microbenchmark + 5 fixes). O reporter foi ajustado para o novo total. **P4 permanece NÃO HOMOLOGADA; retestar no Windows e triar qualquer achado residual.**


**PR de validação:** [#9 — P4 UX e acessibilidade](https://github.com/caiolunardi/GRADIP_Plataforma/pull/9), **draft, sem merge/deploy**.

**Status da fase inicial:** IMPLEMENTAÇÃO DE INFRAESTRUTURA DE QA + CORREÇÕES DE REGRESSÃO. A primeira execução no browser já ocorreu e encontrou 67 falhas; a rodada corretiva acima aguarda novo teste. Não é um parecer de conformidade WCAG nem autorização de publicação. Data: 13/11/2026.

## 1. Mandato

Após o responsável aprovar e publicar a P3/P3.5 V3 nos dois portais institucionais, avançar para a P4 da sequência P0–P5, **sem redesenhar a V3** e sem portar operações acadêmicas. Base git: `main@64ebe48558df3863e79a09dc87bac2cfc708ca95`; branch `feat/p4-homologacao-ux-a11y-20261113`.

A P4 tem dois compromissos distintos: **(a) criar provas executáveis em navegador** e **(b) só declarar homologado o que tiver evidência efetiva**. Não transformar o resultado dos testes Node anteriores em prova de teclado, zoom ou acessibilidade.

## 2. Origem do plano e critérios

- Backlog P0 `docs/pareceres/frontend-ux-p0/BACKLOG_PRIORIZADO.md`, na branch `chatgpt/p0-parecer-consolidado-frontend-ux-20261113`, onda F4. O arquivo **não está na main**; sua leitura não significa que PR #4 foi mergeado.
- Norma ratificada `Context/lunaris-dev/v1/FRONTEND_UX_STANDARD.md`, LUNARIS-DEC-003. LUX 030–036, 040–044, 050–055, 060–063, 070–073, 080–083, 090–093, 100–105, 110–114.
- Fonte para acessibilidade: WCAG 2.2 AA/eMAG, testes automáticos **e** avaliação manual (teclado, NVDA/VoiceOver); axe não certifica WCAG.
- Testes anteriores P1–P3.5: 68 declarados, relatos positivos do usuário em PowerShell, builds Vite e smoke visual dos portais institucionais no desktop.
- Workers atuais em produção beta, **não tocados por esta P4**: Aluno ID `4d07ceee-f550-4865-8e2c-a1a1dc64e7cf` e Servidores ID `3223561d-b114-43ac-bf82-78ccd931852c`.

## 3. O que foi implementado

1. **Correção de contrato:** o `data-page-kind` do Design System V3 atualiza sempre que a SPA troca de rota sem recarregar o shell; fonte de tipo unificada em `src/ui/page-kind.js`, usada por render inicial e repaint. Motivo: havia risco de conservar estilo do arquétipo anterior.
2. **Recuperação de foco:** remover linha repetível restaura foco para próximo campo, anterior ou botão Adicionar; navegar pela barra de etapas coloca foco no título H2 da seção, inclusive com `prefers-reduced-motion`. Código em `src/ui/interaction-recovery.js`.
3. **Testes Node de contrato:** 12 casos em `tests/frontend/p4-contracts.test.mjs`. Total esperado após rodada corretiva: **85 Node** (68 anteriores + 12 iniciais P4 + 5 testes de acessibilidade P4).
4. **Infraestrutura Playwright+axe:** `playwright.p4.config.mjs` inicia automaticamente dois servidores Vite isolados, Aluno em `127.0.0.1:5187`, Servidores em `127.0.0.1:5188`. O uso de `reuseExistingServer:false` impede testar acidentalmente outro checkout.
5. **Matriz navegador:** 19 rotas × 7 larguras × 2 temas = **266 testes automatizados**. Em cada cenário há render, h1, fonte, V3, reflow global, axe WCAG A/AA e exceções JS não tratadas. **Nenhuma regra axe é suprimida.**
6. **Jornadas sintéticas:** 13 testes para perfis, navegação SPA, modais, abas, validação, remoção, foco de seção, filtros, tema entre abas, Grade mobile, Auditoria e proteção contra perda de dados.
7. **Microbenchmark suplementar:** três amostras de DOM fictício 52/500/5000, com tempos de criação/busca e **sem afirmar performance da Grade real**. Total navegador esperado no `test:p4:all`: **280 casos**.
8. **Relatório rastreável local:** `scripts/p4-report.mjs` gera `reports/p4/RESUMO.md` a partir do JSON real do Playwright, com SHA, contagem e falhas; resultados/prints ignorados no Git.

## 4. Provas que continuam pendentes

- Execução real dos 80 testes Node no checkout P4.
- Execução real do Playwright/axe: smoke 13, matriz 266, benchmark 1 e reporte 280.
- Correções baseadas em resultados; **nenhuma violação detectada foi declarada corrigida sem execução**.
- Zoom real 200% e 400%, leitor de tela NVDA/Firefox e VoiceOver/Safari, dispositivo móvel e participação humana.
- Desempenho de Grade render/filtragem com 500/5000 registros (não confundir com microbenchmark genérico de DOM), Core Web Vitals de campo e política institucional de divulgação de dados (`CFUX-015`).
- Se houver falha de matriz, não fazer merge/release P4; documentar CFUX, criticidade, reprodução e correção.

## 5. Documentos operacionais

- [ROTEIRO_POWERSHELL.md](ROTEIRO_POWERSHELL.md) — setup + comandos de testes no PC do responsável.
- [MATRIZ_DE_HOMOLOGACAO.md](MATRIZ_DE_HOMOLOGACAO.md) — rastreabilidade LUX/CFUX e evidências.
- [REGISTRO_DE_ACHADOS.md](REGISTRO_DE_ACHADOS.md) — descobertas de revisão e pendências.
- [VALIDACAO.md](VALIDACAO.md) — resultados com método, sem alegar execução inexistente.
- [RISCO_DADOS_E_PUBLICACAO.md](RISCO_DADOS_E_PUBLICACAO.md) — privacidade, projetos, limites e bloqueadores.

## 6. Fronteiras

Esta branch não modifica banco, OAuth, Worker, domínio `gradip-usp`, versões Cloudflare, Apps Script, algoritmos de Grade, dados docentes, norma LUX ou processos acadêmicos. Não cria GitHub Actions (cota de workflow privado e regras de promoção são independentes). O sistema continua **prévia demonstrativa**, sem segurança real de frontend/segregação por perfil.

**Integrar e publicar** P4 exigem novo aceite humano com logs de Node, Playwright e revisão manual proporcional ao risco. Evitar atualizar a main enquanto a P4 não for avaliada.
