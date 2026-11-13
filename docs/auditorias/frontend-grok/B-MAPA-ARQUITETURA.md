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

## 3. Os 20 pontos da seção 5 do mandato

Evidência de medição: `evidencias/11-arquitetura-secao5.json` (script `11-arquitetura-secao5.cjs`), além dos scripts 01–10. "Bom" = conforme na amostra verificada.

| # | Ponto (texto do mandato) | Avaliação | Evidência | Achados |
|---|---|---|---|---|
| 1 | Separação entre renderização, navegação, estado, eventos, catálogo, componentes e dados | Parcial. Catálogo (`catalog.js`), rotas (`routes.js`) e dados (`grade-2027-1-snapshot.js`) estão separados. `main.js` (261 linhas) junta estado, navegação, eventos, foco, modal e toast. `render.js` junta helpers de componente, shell e 9 páginas. Os módulos de grade, fluxo e auditoria misturam dados demonstrativos, markup e regras. | leitura; tabela de arquivos em 11 | GUX-014, GUX-021 |
| 2 | Coesão e acoplamento dos módulos | Os módulos especializados não importam uns aos outros (baixo acoplamento entre si), mas cada um é acoplado a `main.js` por atributos `data-*` sem registro, e o fluxo docente depende de IDs fixos de demonstração. | importações (11); U03a | GUX-021 |
| 3 | Duplicação de marcação HTML e lógica de apresentação | Alta. `button` ×2, `tag` ×2, `card` ×2 (fluxo e auditoria), `select` ×2 (catalog e fluxo), escape ×4. Fora dos helpers: 27 `<button>` literais (12 em render.js, 10 na grade, 4 na auditoria, 1 no fluxo), 5 `<table>`, 12 `<select>` escritos à mão. | contagem por arquivo (N §2b) | GUX-014, GUX-004 |
| 4 | Responsabilidades concentradas em arquivos grandes | `render.js`: 24,6 kB, linhas de até 1.147 caracteres, 47 funções/arrow. `grade-workflow-preview.js`: 22,1 kB, 71 funções/arrow. `auditoria-preview.js`: 11,2 kB em 57 linhas (até 1.050 caracteres por linha). `auditoria-preview.css`: uma linha de 5.506 caracteres. | 11 (arquivos) | GUX-044, GUX-020 |
| 5 | Estrutura de importações e dependências | Grafo acíclico e raso (§2). `main.js` importa diretamente 5 módulos e `render.js`. Sem dependências de runtime; só devDependencies, sem lockfile. | §2; package.json | GUX-019 |
| 6 | Contratos entre componentes | Inexistentes. Os helpers aceitam HTML cru e não há documentação de propriedades, estados ou semântica. O mesmo nome (`button`) tem contrato de escape oposto em dois arquivos. | C; U08 | GUX-014, GUX-020 |
| 7 | Reutilização real versus reutilização apenas aparente | Aparente. `render.js` exporta só `esc` e os renderizadores de página. `button`/`panel`/`note`/`tag`/`tabbar`/`table` são usados apenas dentro do próprio `render.js` (ex.: `button` 17 chamadas, `panel` 11). Nenhum módulo especializado os importa: cada um redefine os seus e escreve markup literal. O `esc` exportado não é importado por ninguém. O único padrão correto de região rolável (grade semanal) não é reutilizado. | contagem de chamadas; C | GUX-014, GUX-012, GUX-004 |
| 8 | Consistência entre os portais | Bom no shell. Mesmos landmarks (aside "Navegação principal", nav, header, main, footer) e mesmos 3 controles no cabeçalho. Diferenças justificadas: 7 × 12 itens e categorias só em servidores. Inconsistências: o rodapé do aluno fala em "Laboratório", "Minha grade" aparece no portal de servidores e o beta do aluno está publicado de outro build. | 11 (portais); JA-06 | GUX-029, GUX-037 |
| 9 | Roteamento SPA e tratamento de caminhos inválidos | Hash com canonicalização via `replaceState`. O histórico funciona: Voltar retorna às rotas anteriores (11 historicoVoltar). Rotas inválidas ou hostis caem no início sem aviso. Sem título por rota. | U02, K20, 11 | GUX-003, GUX-023 |
| 10 | Persistência de preferências | Bom. Tema (`gradip-theme`) e modo de navegação (`gradip-beta-nav-mode`) persistem, com try/catch em storage. O tema sincroniza entre abas, mas o seletor não. | K21, K22, JS-06 | GUX-024 |
| 11 | Gerenciamento de formulários e dados digitados | Os dados digitados ficam só no DOM: perdidos ao navegar, sem validação acessível, `novalidate` sem substituto. As linhas repetíveis usam DOM API (seguro). Dados digitados são escapados ao reaparecer (U04). | K10–K13, JA-04, JA-05 | GUX-005, GUX-006, GUX-033 |
| 12 | Renderização parcial e completa do DOM | `initShell` recria tudo uma vez. `paintPage` recria `.content-body` inteiro a cada interação (inclusive troca de aba ou de dia). A grade renderiza 3 visões (635 → 1.251 nós). O custo é baixo (≤ 64 ms com CPU 4×). O problema é a perda de foco, não o desempenho. | I §2–3 | GUX-001, GUX-030 |
| 13 | Preservação de foco, estado e posição de rolagem | Foco perdido para BODY após re-render (exceções: célula do mapa de calor e busca da auditoria). A rolagem é preservada nas re-renderizações da mesma rota (400→400; 92→92) e vai ao topo nas trocas de rota (intencional). Ao voltar no histórico, a rolagem não é restaurada exatamente (250→183). O estado de filtros sobrevive na sessão, mas não à recarga. | 02; 10; 11 | GUX-001, GUX-036 |
| 14 | Gerenciamento e limpeza dos eventos | Bom. Delegação global registrada uma vez: 6 listeners em `document` e 15 em `window` (inclui os do navegador e do tema), idênticos depois de 20 navegações e 2 trocas de layout. Nenhum listener por elemento é recriado. O timer do toast é limpo (`clearTimeout`). `matchMedia`/`storage` do tema ficam ativos por toda a vida da página (adequado). | 11 (listeners) | — |
| 15 | Interações entre módulos especializados | Estado em memória compartilhado só via `main.js`. O estado do fluxo sobrevive à troca de rota durante a sessão. Ações do fluxo não geram eventos na Central de Auditoria (8 → 8). Coerente com protótipo sem backend; é requisito futuro, não defeito. | 11 (interacaoModulos) | GUX-018 (requisito futuro) |
| 16 | Tratamento de erros de execução | Ausente no ciclo de render: nenhum try/catch em `paintPage`/`navigate`, nenhum `window.onerror`. Uma exceção induzida deixa a tela anterior com a URL nova, sem mensagem. | 11 (erroInduzido); U03a | GUX-041, GUX-021 |
| 17 | Organização e especificidade de CSS | Cascata por ordem de import e sobrescrita: 42 seletores redefinidos entre arquivos, 22 `!important`, especificidade até (0,6,0). Nenhum seletor de ID. CSS de módulo prefixado (`gp-`, `wf-`, `aud-`), o que é bom. | 11 (css) | GUX-044 |
| 18 | Governança de tokens, temas e variações | Tokens base idênticos ao design system (73 declarações). Módulos com 82 cores literais fora de tokens e gradientes/glow fora do design system. O tema escuro é corrigido módulo a módulo. | CP-00; 11 | GUX-009, GUX-028, GUX-044 |
| 19 | Segurança de interpolação de HTML e atributos | Escape por chamada, não por padrão. Entradas do usuário, Auditoria e Grade estão seguras. Ids/títulos/períodos crus em render.js e no fluxo, e atributos `data-id`/`data-course-id` crus. Ver "Quando innerHTML é seguro" abaixo. | U03–U07 | GUX-013 |
| 20 | Testabilidade e capacidade de evolução | Funções de string puras são fáceis de testar em Node (05 importou os módulos reais sem DOM). Mas não há testes nem CI, o estado é um singleton não exportado e o acoplamento por `data-*` não tem registro. Evolução limitada pela ausência de contratos. | 05; package.json | GUX-020, GUX-014 |

### Quando `innerHTML`/`insertAdjacentHTML` é seguro aqui e quando não é

- **Seguro:** quando toda interpolação de dado passa por `esc` e o HTML restante é literal do código. É o caso da Auditoria, da Grade e dos campos digitados (U04, U06, U07). A técnica em si não é o defeito.
- **Inseguro (latente):** helpers que recebem HTML cru e templates que interpolam ids, títulos e atributos de fontes de dados sem escape (U03/U05 — 13 ocorrências com dados sintéticos).
- **Perda de estado:** reescrever `.content-body` destrói o elemento focado, a seleção e o estado não controlado dos campos. Por isso o foco cai em BODY (GUX-001) e os formulários perdem dados ao navegar (GUX-006).
- **Dificulta testes:** o resultado só é verificável como string ou DOM completo, e não há unidade de componente com contrato.
- **Manutenção:** sem escape automático, a segurança depende de disciplina em cada concatenação.

## 4. Diagnóstico estrutural × local

- **Estrutural (uma causa, muitos sintomas):** ausência de (a) contrato de renderização com escape por padrão, (b) etapa pós-render/pós-rota que trata foco e título, (c) primitivas compartilhadas de Dialog, Tabs/ToggleGroup, Toast, TableScroll, Field e FilterableList, (d) harness de teste, (e) limite de erro no render, (f) cascata CSS em camadas. Cobre GUX-001, 002, 003, 004, 005, 008, 012, 013, 014, 020, 022, 041, 044.
- **Local:** contraste, nomes acessíveis, ícones, títulos, favicon, reduced motion, linhas repetíveis, chip, sincronização do seletor de tema, fechamento do painel do modo abas (GUX-042), visão padrão da grade após redimensionar (GUX-043).
- **Não é problema:** a escolha de Vite + JS puro, o tamanho do bundle, o tempo de interação, o reflow e vazamento de listeners — todos medidos dentro das metas ou sem defeito (ver I, H e script 11).
