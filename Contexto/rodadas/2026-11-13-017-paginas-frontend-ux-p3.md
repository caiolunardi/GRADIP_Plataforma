# Rodada 017 — Adequação seletiva das páginas P3

**Data:** 13/11/2026. **Estado:** implementada em `feat/p3-paginas-ux-20261113` para revisão, sem merge/deploy.

## Histórico e baseline

- P2 publicada nos Workers do Aluno e Servidores conforme logs do responsável, HEAD da main do início da rodada `a60c0b0dbbc8ee9a0f5bb22e2d7063c101c20ee8`.
- P0 backlog F3 e matriz CFUX consultados na branch documental `chatgpt/p0-parecer-consolidado-frontend-ux-20261113` / PR #4. Normas Context LUX e Design GRADIP não modificados.
- Mandato da conversa: “pode prossegui para a P3”.

## Ações feitas

1. Inspeção das 20 rotas do catálogo, organização por 7 Aluno, 12 Servidores, 1 laboratório.
2. `src/ui/page-filters.js`: normalização de acentos, facetas exatas, filtragem por escopo, contador/empty state sem afetar vizinhos.
3. Integração nas páginas Pessoas, dois Gerenciadores, Estrutura (natureza com fixture; habilitação não inventada), Painel Servidores; busca da Secretaria com count/empty.
4. Hierarquia de títulos Grade/Auditoria/Fluxo; texto completo na Grade Agenda sem alterar distribuição das aulas; modo responsivo padrão respeitando escolha manual.
5. Atualização do chip da fonte 2027/1 ao trocar a referência; feedback para rota inexistente, ícones desenhados e favicon GRADIP.
6. 16 novos testes Node em `tests/frontend/pages-p3.test.mjs`; documentação `docs/frontend-p3`.

## Evidência e pendências

- Verificação isolada JS: 20/20 rotas, 15/15 funções do teste P3; arquivo favicon/CSS revisado à parte, sintaxe do controlador aprovada.
- **Não executado:** `npm test` de Node (52 previstos), 3 builds, Chromium/Playwright/axe/tecnologia assistiva e reflow/zoom. Não confundir com P4 ou WCAG.
- Não alterados: backend, algoritmos curriculares, cadastro de docentes, Cloudflare, autenticação, planilhas, método LUX, globais de identidade.
- Continuar com `docs/frontend-p3/ROTEIRO_NAVEGADOR.md`. PR em rascunho, pendente de testes locais e autorização de merge/deploy.

