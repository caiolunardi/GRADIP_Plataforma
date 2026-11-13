# GRADIP — Rodada 015: fundação da arquitetura Frontend/UX (P1)

**Data:** 13/11/2026 · **Rodada:** GRADIP-P1-FRONTEND-UX-20261113 · **Tipo:** implementação de fundação, limitada a frontend e documentação. **Status:** EM BRANCH PARA REVISÃO, não merged/deploy.

## Proveniência

- Main base: `4ed21cf52095328140bd15440bcf4f613a2c1de6` (não modificada).
- P0: Parecer consolidado PR #4, em rascunho; auditorias PR #2 e #3 igualmente sem merge.
- Branch P1: `feat/p1-fundacao-frontend-ux-20261113`; commit final estará no PR.
- Norma LUX: `Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c` (DEC-003) — nenhum ajuste feito.
- Design system: `Sistemas_IPUSP_GoogleScript/docs/UX_DESIGN_SYSTEM.md`; folhas CSS preservadas.
- Autorização: responsável aprovou prosseguir para P1, preservando os dados docentes da prévia e sem autorizar merge/deploy.

## Trabalho da rodada

1. Criar primitivas `ui/escape`, `ui/focus`, `ui/route-lifecycle`, `ui/view-state`, `ui/render-guard` e `ui/feedback`.
2. Aplicar foco/restauração em `paintPage`, atualização de título e foco em `navigate`, recuperação genérica de falha e sincronia de seletor de tema.
3. Consolidar os quatro `esc` locais em uma fonte de verdade, escapando IDs, semestre, créditos e dia nos pontos identificados por provas sintéticas.
4. Adicionar `tests/frontend/foundation.test.mjs` com 12 casos e script `npm test` sem dependências novas.
5. Documentar arquitetura/contratos/render safety/limites de CSS/gates/rollback em `docs/frontend-p1/`.
6. Não alterar CSS, snapshot da grade, lógica de negócio, Cloudflare, banco, Apps Scripts ou norma.

## Prova e limites

- V8: verificação sintática de módulos editados, carregamento de 20 entradas e duas injeções de ID sintético escapadas; 20/20 renderizações bem sucedidas.
- `npm test`, builds Vite reais, browser/Playwright/axe, leitores de tela, CWV p75: **NAO_EXECUTADO nesta sessão**; documentos `docs/frontend-p1/VALIDACAO.md` e `GATES_TESTES.md`.
- Não homologar P1, UX/WCAG ou integração funcional com base nestes ensaios.

## Pendências de continuidade

1. Revisar os arquivos e diff do PR; executar comandos Node/Vite na máquina com checkout, guardar log.
2. Reexecutar as provas de teclado pós-render, títulos hash, erro de render, tema cross-tab e payload DOM.
3. Aguardar decisão humana de merge/revisão. Após aceite, planejar P2 com PR separado para Dialog, Tabs, Field, Toast, TableScroll, EmptyState e contraste.
4. Manter frente do banco/Claude/Grok isolada; não inferir regra acadêmica da prévia.

**Ponto de entrada:** `docs/frontend-p1/README.md`, depois `VALIDACAO.md` e `GATES_TESTES.md`.
