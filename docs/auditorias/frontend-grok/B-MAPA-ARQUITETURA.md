# B — Mapa de arquitetura do frontend

SHA auditado: `4ed21cf52095328140bd15440bcf4f613a2c1de6` (main, 13/11/2026 09:49 BRT). Método: leitura integral de `src/`, `index.html`, `package.json`, `wrangler*.jsonc` e builds locais nos três modos. Nenhum arquivo do produto foi alterado.

## 1. Visão geral

| Aspecto | Situação observada | Evidência |
|---|---|---|
| Stack | Vite 7 (resolvido 7.3.8), JavaScript puro (ES modules), CSS puro; sem framework, sem TypeScript, sem `vite.config` | package.json; ls do repositório |
| Entradas | `index.html` (lang pt-BR, um `#app`) → `src/main.js` | index.html |
| Públicos | Um código, três modos de build: `aluno`, `servidores`, `laboratorio` (padrão); cada bundle tem os 20 módulos | saída do `vite build` (20 modules transformed) |
| Roteamento | Hash (`#/aluno/...`, `#/servidor/...`), `resolveRoute` em `src/modules/routes.js`; rota inválida → início do perfil sem aviso | routes.js; teste U02/K20 |
| Estado | Um objeto `state` em `main.js` L23 (view, audience, tab, modal, navMode, rows, grade, workflow, audit); só `navMode` e tema persistem (localStorage) | main.js L17–23 |
| Renderização | Concatenação de strings → `innerHTML` (`initShell` reescreve tudo; `paintPage` reescreve `.content-body`); modal por `insertAdjacentHTML` | main.js L27–78 |
| Eventos | Delegação global em `document`: 2 `click`, `input`, `change`, `submit`, `keydown` (Escape), `hashchange` | main.js L121–255 |
| Foco | Sem gerenciamento após render, exceto mapa de calor, busca da Auditoria e retorno de foco do modal | GUX-001 |
| Estilos | Ordem de import (main.js L1–8) define a cascata: `legacy-theme.css` → `styles.css` → `legacy-look.css` (sobrescreve) → `grade-preview.css` → `grade-workflow-preview.css` → `auditoria-preview.css` → `sidebar-categorias.css` | main.js L1–8 |
| Tema | `legacy-theme.js` (IIFE `window.GradipTheme`, claro/escuro/sistema, evento `storage`), tokens idênticos a `shared/GradipTema.html` do design system (73 declarações) | comparação de tokens |
| Ícones | `src/ui/icons.js` (aliases, fallback silencioso para `info`) e `legacy-icons.js` | GUX-027 |
| Dados | Constantes de demonstração em `catalog.js`; `grade-2027-1-snapshot.js` com 52 registros da planilha 2027/1 (contém nomes reais de docentes — GUX-016) | — |
| Segurança | Sem segredos/URLs externas no bundle; 4 funções de escape; vários helpers sem escape (GUX-013) | varredura do bundle; U03–U08 |
| Build/deploy | Sem lockfile (GUX-019); Cloudflare Workers static assets com `not_found_handling: single-page-application`; sem cabeçalhos de segurança (GUX-015) | wrangler*.jsonc; curl |
| Divisão de código | Inexistente; aluno e servidores recebem os mesmos módulos (~102,6 kB JS, 32,9 kB gzip; CSS 66,6 kB, 12,7 kB gzip) | build local |
| Testes/CI | Inexistentes (GUX-020) | package.json |

## 2. Grafo de dependências

```
index.html
└── src/main.js  (estado, roteamento, eventos, modal, toast, foco)
    ├── importa também diretamente: catalog.js, routes.js, grade-preview.js, grade-workflow-preview.js, auditoria-preview.js
    ├── src/pages/render.js        (shell + helpers + páginas genéricas: formulários, pessoas, gerenciadores, diplomas, estrutura, servidores)
    │   ├── src/modules/catalog.js (módulos, perfis, formulários, dados demo)
    │   ├── src/ui/icons.js ── src/ui/legacy-icons.js
    │   ├── src/modules/grade-preview.js ── grade-2027-1-snapshot.js
    │   ├── src/modules/grade-workflow-preview.js
    │   └── src/modules/auditoria-preview.js
    ├── src/modules/routes.js ── catalog.js
    └── src/design/legacy-theme.js (global window.GradipTheme)
CSS (main.js L1–8): legacy-theme.css → styles.css → legacy-look.css → grade-preview.css → grade-workflow-preview.css → auditoria-preview.css → sidebar-categorias.css
```

## 3. Vinte pontos de arquitetura avaliados

| # | Ponto | Avaliação | Achados |
|---|---|---|---|
| 1 | Separação de responsabilidades | `main.js` concentra estado, roteamento, eventos, foco e feedback; módulos de página misturam dados, markup e regras do fluxo | GUX-014, GUX-021 |
| 2 | Contrato de componentes | Funções de string sem API documentada; mesmos nomes com contratos opostos | GUX-014, GUX-020 |
| 3 | Renderização segura | Escape por chamada, não por padrão | GUX-013 |
| 4 | Gerenciamento de foco | Ausente no ciclo de render e de rota | GUX-001, GUX-003 |
| 5 | Roteamento | Hash simples, canonicalização correta, sem título nem 404 | GUX-003, GUX-023 |
| 6 | Estado | Objeto único simples (bom para o porte); estado de formulário só no DOM; filtros fora da URL | GUX-006, GUX-036 |
| 7 | Eventos | Delegação global eficiente; acoplamento por atributos `data-*` sem registro central | — |
| 8 | Primitivas de interação | Modal, abas, toast e tabela sem primitiva compartilhada | GUX-002, GUX-004, GUX-008, GUX-012 |
| 9 | Cascata CSS | Sobrescrita por ordem de arquivo (`legacy-look` sobre `styles`); funciona, mas cria pares de cor não revisados | GUX-010 |
| 10 | Tokens e tema | Tokens fiéis ao design system; módulos novos usam cores literais | GUX-009, GUX-028 |
| 11 | Sincronização de tema | Tema sincroniza entre abas; controle não | GUX-024 |
| 12 | Ícones | Fallback silencioso | GUX-027 |
| 13 | Dados de demonstração | Acoplamento a IDs fixos; snapshot com dados reais | GUX-021, GUX-016 |
| 14 | Segmentação por público | Visual; bundles idênticos em conteúdo | GUX-018 |
| 15 | Desempenho | Folgado (ver I); três visões da grade no DOM | GUX-030 |
| 16 | Build reprodutível | Sem lockfile | GUX-019 |
| 17 | Deploy e proveniência | Portais publicados de SHAs diferentes; sem registro de SHA na UI | GUX-037 |
| 18 | Segurança HTTP | Sem cabeçalhos | GUX-015 |
| 19 | Testes e CI | Inexistentes | GUX-020 |
| 20 | Código morto e resíduos | `secoesMenu` não usado | GUX-038 |

## 4. Diagnóstico estrutural × local

- **Estrutural (uma causa, muitos sintomas):** ausência de (a) contrato de renderização com escape por padrão, (b) etapa pós-render/pós-rota que trata foco e título, (c) primitivas compartilhadas de Dialog, Tabs/ToggleGroup, Toast, TableScroll, Field e FilterableList, (d) harness de teste. Cobre GUX-001, 002, 003, 004, 005, 008, 012, 013, 014, 020, 022.
- **Local:** contraste, nomes acessíveis, ícones, títulos, favicon, reduced motion, linhas repetíveis, chip, sincronização do seletor de tema.
- **Não é problema:** a escolha de Vite + JS puro, o tamanho do bundle, o tempo de interação e o reflow — todos medidos dentro das metas (ver I e H).
