# GRADIP Design System V3 — Clareza Institucional

**Atualização de consolidação (13/11/2026):** P3 via PR #7 e P3.5 via PR #8 foram integradas em sequência à `main` após aceite humano. Merge commits `ffa92d26` (P3) e `c2637c70` (P3.5). **V3 ainda não publicada na Cloudflare**. As referências abaixo a draft/branch são históricas. Testes Node (68) e builds Vite 3/3 sobre a `main` final continuam pendentes de log real; não declarar conformidade WCAG.


**PR:** [#8 — P3.5 Design System V3](https://github.com/caiolunardi/GRADIP_Plataforma/pull/8), **draft empilhado sobre o PR #7 da P3**.

**Versão:** V3.0.0-rc1 · **Rodada:** P3.5 / 13-11-2026 · **Estado:** PROPOSTA IMPLEMENTADA EM BRANCH PARA AVALIAÇÃO; NÃO HOMOLOGADA OU PUBLICADA.

## Objetivo de produto

Transformar um conjunto de interfaces derivadas de diversos aplicativos GAS em uma plataforma institucional consistente, moderna e orientada às tarefas reais do Serviço de Graduação. O método Lunaris DEV/LUX estabelece a qualidade; a **marca e os tokens locais pertencem à GRADIP**.

**Princípio:** primeiro a tarefa, depois a informação, por último o ornamento.

## Linhagem e autoridade

- **Base:** `feat/p3-paginas-ux-20261113@3db990ae061c244032a3f0c9192cbda94b470bef`, PR #7, ainda draft e NÃO mergeado.
- **Esta branch:** `feat/p35-design-system-v3-20261113`, **empilhada sobre P3**. PR V3 deve mirar a branch P3 até que ela seja integrada.
- **LUX ratificada:** `caiolunardi/Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`, `lunaris-dev/v1/FRONTEND_UX_STANDARD.md`, LUNARIS-DEC-003.
- **Identidade prévia:** `caiolunardi/Sistemas_IPUSP_GoogleScript@a08959c557bce551907e75f1db3e1183c5647064`, `docs/UX_DESIGN_SYSTEM.md` e `docs/UX_COMPONENT_RECIPES.md`.
- **P1–P3:** arquiteturas, componentes e páginas existentes permanecem como contratos funcionais. Responsável relatou testes da P3 no localhost dos dois públicos, mas sem fornecer saída de Node/Vite/axe.

## Entregas de código P3.5

1. `src/design/v3-tokens.css` — aliases semânticos de `--gradip-*`; nenhum token institucional alterado.
2. `src/design/v3-shell.css` — cabeçalho, navegação, página, contexto e estrutura responsiva.
3. `src/design/v3-components.css` — painéis, cartões, métricas, abas, campos, botões, alertas, tabelas e modais.
4. `src/design/v3-pages.css` — arquétipos de tarefa: entrada, formulários, gestão, Grade, Auditoria e fluxos da Grade.
5. `src/pages/render.js` — opt-in `data-design-system="v3"` e `data-page-kind` do catálogo; `src/main.js` importa a camada visual ao final.
6. `design-lab.html` — laboratório isolado para inspeção **em localhost**, com claro/escuro/sistema, componentes e interações fictícias. Não faz chamadas de rede nem grava dados.
7. `tests/frontend/design-v3.test.mjs` — 16 verificações de contratos, reversibilidade, acessibilidade estrutural e contraste calculado de pares da paleta real.

**Total esperado no npm test da branch:** 12 (P1) + 24 (P2) + 16 (P3) + 16 (P3.5) = **68 testes declarados**. Houve 16/16 verificações isoladas V8 com mocks de Node/FS, **não** execução efetiva de npm test, Vite ou navegador.

## Guia de documentos

- [DIRECAO_VISUAL.md](DIRECAO_VISUAL.md) — identidade, hierarquia, tipografia, densidade e limites.
- [TOKENS_E_CONTRASTE.md](TOKENS_E_CONTRASTE.md) — tokens, paleta derivada e contrastes de pares.
- [CATALOGO_E_CONTRATOS.md](CATALOGO_E_CONTRATOS.md) — API visual e estados dos componentes compartilhados.
- [ARQUETIPOS_ROTAS.md](ARQUETIPOS_ROTAS.md) — matriz de padrões para as 20 rotas.
- [GATES_QA_E_ROLLBACK.md](GATES_QA_E_ROLLBACK.md) — testes, decisão de integração e rollback.
- [LABORATORIO.md](LABORATORIO.md) — como abrir o estudo visual no PC.
- [ADR_V3.md](ADR_V3.md) — racional de arquitetura, alternativas e fronteiras.

## Fronteiras explícitas

**Não alterados:** logos USP/IPUSP, tokens `--gradip-*`, algoritmo/dataset da Grade 2027/1, contratos de API, backend/banco, autenticação, Workers/Wrangler, Apps Scripts, perfis/rotas, norma Context/LUX e mecanismos de foco, Dialog, Tabs, Field e Toast.

**WCAG 2.2 AA é objetivo, não certificação.** Testes de contraste de tokens são insuficientes para afirmar conformidade de componentes renderizados. A P2 continua publicada nos Workers; P3 e P3.5 ainda estão em PRs separados, fora de produção.
