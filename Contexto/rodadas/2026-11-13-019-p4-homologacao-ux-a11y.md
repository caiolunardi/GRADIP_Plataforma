# Rodada 019 — GRADIP P4, engenharia de homologação UX/a11y

**Data:** 13/11/2026. **Base:** `main@64ebe48558df3863e79a09dc87bac2cfc708ca95`. **Branch:** `feat/p4-homologacao-ux-a11y-20261113`. **Status:** implementação local proposta para QA, sem merge/deploy. **Mandato:** usuário autorizou P4 após screenshots da V3 publicada.

## Resultado de engenharia

- Revisão da P0 F4 na branch `chatgpt/p0-parecer-consolidado-frontend-ux-20261113` e da norma ratificada LUX; não há incorporação automática da P0/Context à main.
- Problemas de código identificados: arquétipo V3 obsoleto no repaint entre páginas, perda de foco na remoção de linha repetível, navegação por etapa sem foco no título. Correções localizadas no frontend apenas.
- `src/ui/page-kind.js` compartilhado por `renderShell`/`paintPage`; `src/ui/interaction-recovery.js` implementa destinos estáveis.
- `tests/frontend/p4-contracts.test.mjs`: 12 novos casos, **12/12 PASS no V8 isolado com mocks** (não Node real).
- `playwright.p4.config.mjs` + `tests/p4/`: ambos portais Vite locais em portas 5187/5188, 266 cenários de rota/tema/largura com axe e reflow; 13 jornadas sintéticas, 1 benchmark DOM 52/500/5000 **não representativo do renderizador real da Grade**.
- Reporter em `reports/p4/` e script de resumo com SHA; diretório ignorado no Git.
- `package.json` com devDependencies diretas fixas Playwright 1.65.0 / axe 4.14.0; sem lockfile real (CFUX-018 aberta). Sem criação de Actions ou uso da cota do GitHub.
- `docs/frontend-p4/`: matriz de aceitação, roteiro PowerShell, achados, evidências e riscos.
- **Pendentes:** npm test Node 80, builds 3/3, navegador 280 testes, revisão axe, zoom/AT e autorização humana antes de merge/deploy. P4 não declarada homologada.
- CFUX-015 de política do snapshot de docentes permanece não resolvida. Nenhum dado acadêmico real foi adicionado nesta rodada.

## Retomada
Conferir HEAD e PR P4, abrir checkout da branch, executar `npm install --package-lock=false`, `npx playwright install chromium`, `npm test`, builds e `npm run test:p4:smoke`; só depois `npm run test:p4:all` e relatório. Resolver falhas em commits revisáveis e manter produção V3 intacta.

## PR para homologação (13/11/2026)

- https://github.com/caiolunardi/GRADIP_Plataforma/pull/9 (draft, base main).
- Matriz ampliada com teclado: Tab foca skip-link e Enter foca main, em 266 cenários antes de aplicar tema e axe. Sem resultados Playwright executados ainda.
- Produção Cloudflare V3 institucional não alterada.

## Continuação: primeira execução no PowerShell e ciclo corretivo

- Log de 13/11/2026 do responsável: 80/80 `npm test`, 3/3 builds Vite com 44 módulos cada, 13/13 smoke Playwright.
- Matriz inicial de 280 casos: **213 PASS / 67 FAIL**, relatório local produzido.
- Categorias: Grade 28 falhas de nome acessível (com contraste dark em 14); Auditoria 8 overflow +3 status light; fluxo colaborativo 28 falhas de contraste miniaturas light.
- Corrigidos na branch PR #9: remoção de `aria-label` conflitante de botões `gp-aula`, novo CSS `a11y-p4.css` para contraste/scroll escopado após V3.
- 5 contratos Node a11y novos passaram **5/5 V8 isolado**; 5 browser `@fix` e novo total 285 aguardam execução no PC. Reporter atualizado.
- Sem merge/deploy, sem alteração acadêmica. Produção V3 institucional preservada.
