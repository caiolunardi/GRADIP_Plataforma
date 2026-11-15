# P3 — Evidências, limites e aceite

**Atualização 13/11/2026:** PR #7 da P3 foi mergeado (`ffa92d26`), seguido pela P3.5 PR #8 (`c2637c70`), com autorização do responsável para consolidação. A prova humana da P3 em Aluno/Servidores no localhost foi relatada. Os apontamentos anteriores de PR aberto refletem um estágio anterior; `npm test`, builds finais e homologação de acessibilidade continuam sem log formal. Nenhum deploy da P3/V3 ocorreu nesta operação.


## Evidência realizada nesta sessão

1. HEAD da baseline confirmado em main: a60c0b0dbbc8ee9a0f5bb22e2d7063c101c20ee8.
2. Branch P3 isolada, com alterações em componentes de página, filtros, roteamento, CSS localizado, assets e testes.
3. Em executor V8 isolado: **20/20 rotas** foram renderizadas com shell sem exceção; verificações específicas de People/Manager/Servers/Structure/Grade/Workflow/Audit passaram.
4. Prova sintática isolada de main.js passou; filtros normalizados, origem, viewport, rotas inválidas, ícones, favicon e CSS foram inspecionados.
5. **15/15 funções da suíte P3** executadas com asserts simulados passaram; o caso adicional de arquivo asset (favicon/CSS) foi verificado separadamente por conteúdo consultado. A suíte Node versionada tem **16 testes**.
6. P1 tem 12 testes declarados, P2 24, P3 16. Total esperado ao rodar npm test na branch P3: **52 testes**. **Ainda não há log Node/Vite desta branch.**

**Não confundir** verificação V8 isolada com npm test, build Vite, browser/axe, WCAG, monitoramento de UX ou performance real.

## Gates ainda NÃO EXECUTADOS

- npm test real em checkout local: 52 testes, zero falhas/skips inesperados.
- npm run build:aluno, npm run build:servidores e npm run build:laboratorio na P3.
- Chrome/Firefox: filtros de 4 rotas, contador/vazio, Grade, workflow, menu, modal e badges.
- Navegadores com viewport 320, 390, 768, 1024 e 1440; zoom 200/400; duas paletas.
- Teste de acessibilidade por teclado/axe e, quando disponível, leitor de tela.
- Benchmark antes de tocar bundles e renderização da Grade.
- Regressão de formulário com campos digitados, dirty guard, modal Dialog, abas e notificações da P2.

## Veredito provisório

**IMPLEMENTADO E TESTADO EM ISOLAMENTO COM RESSALVAS.** P3 aguarda logs Node/Vite/browser. PR em draft, sem merge e sem deploy. Workers continuam com as versões publicadas da P2:
Aluno ea77deca-cba5-4e72-b7aa-c1ed70f2d5df; Servidores 0ff61684-8eeb-4c52-892b-791c5050db59 (log Wrangler enviado pelo responsável, 13/11/2026).
