# Rodada 016 — Componentes Frontend/UX, P2 (13/11/2026)

**Estado:** implementação em branch, P2 não mergeada/publicada.

- Base: main fde99e4b96e0e72405c27901908c7c8f98f19011, depois da P1.
- P1 publicada pelo responsável nos Workers Aluno (versão 3945cf72) e Servidores (3c1188a5).
- Branch: feat/p2-componentes-ux-20261113.
- Norma Context/LUX 1bf1b6b9 ratificada e design GRADIP legado preservados.

## Trabalho

1. Dialog com inert/foco/Escape/scroll lock; Tabs com APG e ToggleGroups para filtros da Grade.
2. Fields requeridos, feedback de erro e foco; confirmação de descarte de formulário; erros docentes associados.
3. Tabela rolável com caption/th/área focável, EmptyState e Toast anunciado sem ocultar live region.
4. Nome correto no layout Menu/Abas, fonte 2027/1 não oficial em mobile, contraste n3 corrigido.
5. Fallback negativo: pessoa inexistente não mostra outra ficha; docente sem disciplinas retorna estado vazio.
6. 24 testes P2 versionados (além dos 12 P1), 20/20 rotas recompostas no V8 isolado.

## Provas e bloqueios

Provas desta sessão: V8 isolado PASS 24/24, 20/20 views, parse controlador. **Não executado:** npm test real, builds Vite P2, Chromium/axe, zoom, leitor de tela, deploy. Nenhuma alteração de backend, CSS legado/tokens, dado docente, Cloudflare, Apps Script ou norma de método.

## Continuidade

Começar por docs/frontend-p2/README.md, VALIDACAO.md, ROTEIRO.md; rodar npm test (36 esperados), builds 3/3 e roteiro de browser em ambos públicos. Abrir/revisar PR, não fazer merge/deploy sem aceite humano separado. Para P3 auditar páginas e jornadas apenas depois do gate P2; front de dados deve permanecer em fila separada.
