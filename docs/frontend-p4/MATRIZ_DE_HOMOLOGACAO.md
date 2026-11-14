# Matriz de homologação P4 — cobertura e critérios observáveis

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


**Fonte:** backlog F4 da P0 (branch `chatgpt/p0-parecer-consolidado-frontend-ux-20261113`), LUX ratificada, WCAG 2.2 AA/eMAG. O quadro atualizado distingue a primeira execução efetiva (80 Node, 280 browser) da bateria corretiva ainda pendente (85 Node, 285 browser). [P4-Snn] = jornada em `tests/p4/journeys.spec.mjs`; [P4-M] = `tests/p4/matrix.spec.mjs`.

## 1. Cobertura automática planejada

| Camada | Total esperado | Implementação | Tipo de prova | Estado |
|---|---:|---|---|---|
| Contratos Node P1–P3.5 | 68 | `tests/frontend/*.test.mjs` anteriores | unidade estática/isolada | aprovado anteriormente por relato humano |
| Contratos Node P4 iniciais | 12 | `p4-contracts.test.mjs` | regressão de arquétipo e foco | **12/12 PASS em npm test da primeira rodada** |
| Contratos Node P4 corretivos | **5** | `p4-a11y-regressions.test.mjs` | rótulos Grade, CSS/contraste, scroll Auditoria | **5/5 V8 isolado; Node real pendente** |
| Browser: matriz | **266** | 19 rotas × 7 larguras × 2 temas | h1/rotas/V3/Tab+skip-link+Enter/foco principal/reflow estreito/overflow/axe/JS exceptions | **1ª execução realizada: 67 FAIL, reteste pendente** |
| Browser: jornadas | **13** | P4-S01–S13 | teclado/form/rotas/recovery/multiaba/Grade/Auditoria/modal | **13/13 PASS na 1ª execução** |
| Browser: perf | **1** | P4-P01 | microbenchmark genérico sintético, 52/500/5000 | **1/1 PASS na 1ª execução; não mede Grade real** |
| Browser: regressões corretivas | **5** | P4-F01–F05 | Agenda, Semana+modal, Calor, Audit mobile, Fluxo miniatura | **NÃO EXECUTADO** |
| **Browser completo da nova rodada** | **285** | `npm run test:p4:all` | Chrome Chromium local | **PENDENTE DE RETESTE** |

**Matriz de rota (19):** 7 Aluno (Painel, 5 formulários, Grade) + 12 Servidor (Painel, Pessoas, Habilitações, Trancamento, Diplomas, Estrutura, Grade, Auditoria, 4 etapas colaborativas). A tela `inicio` do laboratório é a 20ª rota do catálogo e **não** entra no total das 19 rotas de público fixo. O showroom `design-lab.html` também não substitui os portais.

**Larguras:** 320, 360, 390, 480, 768, 1024, 1440 CSS px, no tema Claro e Escuro. **Não confundir viewport em 320px com execução de zoom real em 400%**; a inspeção manual continua necessária.

## 2. Rastreabilidade CFUX / LUX

| CFUX / LUX | Risco | Prova automática implementada | Prova manual ainda necessária |
|---|---|---|---|
| CFUX-001/003/022, LUX-032/041 | foco/roteamento SPA | P4-S02, S03, S07; Node P4 arquétipos | Back/Forward, entrada por URL, anúncios de título e destino do foco |
| CFUX-002/008, LUX-030/031 | diálogo e anúncio | P4-S03, S13 (axe com modal aberto) | NVDA/VoiceOver, trap completo Tab/Shift+Tab e Toast |
| CFUX-004/024, LUX-031/042 | Tabs/sidebar | P4-S04, matriz links por rota | navegação de categories details e modo Abas em 320 |
| CFUX-005/006/007, LUX-050–055 | form e dirty guard | P4-S05, S06, S07, S12 | erros variados, documento ilustrativo, cancelamento e recovery |
| CFUX-009/010/011, LUX-033–035/063 | contraste, nomes e scroll | axe da matriz, S13, global overflow | zoom real 200/400, contraste computado local, tabela, texto espaçado |
| CFUX-015/016, LUX-054/082/110 | dados e honestidade do beta | origem explícita na matriz/P4-S01/S11 | **decisão institucional sobre dados públicos**, confirmação fontes 2027/1 |
| CFUX-017/018/033, LUX-070/071/073/103 | performance e release | artefatos Playwright, Node e P4-P01 | Grade 52/500/5000 no algoritmo real, p75 CWV e lockfile |
| CFUX-020/021/025/028/029, LUX-041/060–063/093 | orientação, filtros, Grade | P4-S08/S10/S11 + matriz | usabilidade com usuários representativos, Grade zoom, busca do item atual |
| CFUX-030/032, LUX-032/052 | foco de etapa/remover/reduce | correção `interaction-recovery` + Node e P4-S06/S07 | leitor de tela e scroll zoom |
| CFUX-036, LUX-021/101 | cascata e identidade V3 | V3 CSS opt-in + matriz Claro/Escuro | screenshots comparativas e futura limpeza da cascata |
| CFUX-012/014/035, LUX-080–083 | sink/headers/falha | Node preexistente e matriz de exceções JS | avaliar CSP/headers HTTP em release, segurança/beta |
| CFUX-034, LUX-053/054/081 | decisão acadêmica real | NÃO SE APLICA à prévia sem backend | implementação e autorização futura; não simular confirmação real |

## 3. Julgamento proporcional

- **BLOQUEIO CRÍTICO:** perda de funcionalidade essencial, exposição não autorizada de dados, falha de autorização em sistema real. Esta prévia não possui operações reais; governança dos dados do snapshot permanece pendente.
- **BLOQUEIO ALTO:** controle inacessível por teclado, erro de foco que inviabiliza jornada, título/label/feedback comprometidos, falha de WCAG A/AA detectável e não justificada.
- **MÉDIO:** problema material de leitura/reflow, inconsistência entre portais, resultado de pesquisa pouco claro, regressão perceptível de performance.
- **BAIXO:** detalhes cosméticos locais sem prejuízo funcional, com justificativa e revisão.

Nenhum resultado da P4 equivale a permissão para tratar dados reais ou liberar backend. Um resultado de axe 0 violações não certifica WCAG nem eMAG. Cada falha reproduzível deve virar um achado de correção com origem, severidade e confirmação após nova execução.

## 4. Roteiro manual de homologação

1. **Aluno:** localizar o formulário, validar vazio, corrigir, cancelar alteração, voltar, localizar Grade, alternar Agenda/Semana/Calor.
2. **Servidor:** localizar Pessoa, abrir ficha, fechar sem perder foco; gerenciadores e abas; filtrar pendentes e vazios; percorrer Secretaria/Docente/Conferência/Consolidação e Auditoria.
3. **Navegação:** desktop e celular, duas preferências (menu/abas), links e histórico, Escape e retorno, indicador de página atual.
4. **Responsividade:** zoom real 200/400, 320–1440, orientação horizontal, tabelas bidimensionais com scroll contido e legendas.
5. **Tecnologia assistiva:** NVDA/Firefox e VoiceOver/Safari quando disponíveis; documentar indisponibilidade como lacuna, não PASS.
6. **Governança:** revisar conteúdo demonstrativo, confirmar que não há envio real e obter autoridade sobre eventual divulgação de docentes.

### Status da P4

**Instrumentação implementada. Homologação P4 aguardando execução e evidências no PC do responsável.** Não marcar a etapa completa enquanto houver casos sem resultado.
