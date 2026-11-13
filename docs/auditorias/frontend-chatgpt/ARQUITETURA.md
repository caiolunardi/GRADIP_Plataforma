# B — Mapa arquitetural e dependências

```text
index.html -> src/main.js (orquestração de UI e event delegation)
  ├─ src/modules/routes.js -> src/modules/catalog.js (20 entradas, 2 perfis)
  ├─ src/pages/render.js
  │   ├─ catalog.js
  │   ├─ src/ui/icons.js -> src/ui/legacy-icons.js
  │   ├─ grade-preview.js -> grade-2027-1-snapshot.js
  │   ├─ grade-workflow-preview.js
  │   └─ auditoria-preview.js
  ├─ grade-preview.js (estado, filtros e mapa)
  ├─ grade-workflow-preview.js (estado e transições sintéticas)
  └─ auditoria-preview.js (estado e filtros)

CSS: legacy-theme.css -> styles.css -> legacy-look.css ->
     grade-preview.css -> grade-workflow-preview.css -> auditoria-preview.css ->
     sidebar-categorias.css (ordem de importação em main.js:1-8)
Tema: legacy-theme.js -> data-theme / localStorage[gradip-theme]
Preferência de navegação: main.js -> localStorage[gradip-beta-nav-mode]
Infra: npm build:aluno/build:servidores -> Vite --mode -> dist/aluno|servidores
       wrangler.jsonc|wrangler.servidores.jsonc -> dois Workers com SPA fallback
```

## Fronteiras já existentes
- **Dados de demonstração:** `catalog.js`, `grade-2027-1-snapshot.js`, fixtures de Grade/Fluxo/Auditoria.
- **Seleção de audiência:** `import.meta.env.MODE`, em `main.js:22`. Uso apenas de apresentação, NÃO autorização.
- **Renderização:** `renderShell`, `renderPage`, `renderModal` + helpers HTML; módulos retornam strings.
- **Estado:** um objeto em memória (`main.js:23`), subdividido em `grade`, `workflow`, `audit`; `state.tab`, `rows`, `navMode`, `modal`.
- **Navegação:** hash canonicalizado por `resolveRoute`; `replaceState` corrigindo caminhos inválidos; `hashchange`.
- **Eventos:** delegação em `document` para click, input, change, submit, keydown e um `hashchange` em window; o tema tem listeners próprios para storage/matchMedia.

## Custos arquiteturais
1. `main.js:27-35` usa `innerHTML` para o shell e conteúdo e `insertAdjacentHTML` para modal; legal com conteúdo controlado/escapado, mas reconstrução de controles exige contrato explícito de foco/estado, hoje ausente.
2. `render.js:9-11` recebe `label`, `actions`, `extra` HTML cru; API confia que chamadores conhecem contexto de escape. Ao crescer, falhas se multiplicam; estudar objetos DOM ou encoder central e API para attrs.
3. UI, regras de filtro e transições no controlador central formam um multiplexador de ações com `data-*`; risco de colisão de nomes e manutenção ao adicionar centenas de componentes. Há vantagem de um listener estável — preservar o aspecto positivo.
4. Funções `button/card/tag` surgem em `render.js`, `grade-workflow-preview.js` e `auditoria-preview.js`; serviços semânticos equivalentes não compartilham contrato. Mas `miniGrade` e `mapaCalor` podem ficar especializados por terem semânticas diferentes.
5. Build por MODE modifica rotas, mas imports estáticos em `main.js` referem todos os módulos, inclusive outros públicos. Sem análise do bundle não afirmar ganho em bytes; antes da produção conferir partição/deferred load.
6. CSS tem tokens centrais e escopos locais `.gp-`, `.wf-`, `.aud-`; coexistem regras globais de `table`, `th`, `.tabs`, modais e overrides do tema. Governar a precedência, não inventar novo tema.
7. Nenhum arquivo de teste ou `vite.config.js` apareceu na árvore do SHA auditado; isso é inventário, não prova de que nenhum teste exista fora do repositório.

## Respostas ao checklist de arquitetura (20 dimensões)
| Dimensão | Leitura evidenciada | Situação |
|---|---|---|
| Render x rota | módulos apartados, shell/render misturam UI | PARCIAL |
| Coesão | específicos por domínio; controller concentra eventos | PARCIAL |
| Duplicação | botões/cards/chips/heatmap múltiplos | PARCIAL |
| Responsabilidades grandes | render.js 24 KiB; workflow.js 22 KiB; main.js 12 KiB | RISCO |
| Imports | estáticos, ciclo não observado no mapa | VERIFICADO_ESTATICO |
| Contratos | funções e data-* implícitos | LACUNA |
| Reutilização | shell real; APIs internas não isoladas | PARCIAL |
| Portais | build e tema compartilhados | BASE_POSITIVA |
| Roteamento | fallback em URL inválida | TESTADO_EM_FUNCAO |
| Preferências | nav/tema via localStorage | TESTADO_ESTATICO |
| Formulário | campos e estado no DOM; rascunho não guardado | RISCO |
| Render parcial | content-body inteiramente substituído | VERIFICADO_ESTATICO |
| Foco/rolagem | rola topo sem foco SPA; calor recupera foco | LACUNA |
| Eventos | delegation no document; sem remover por render | BASE_POSITIVA |
| Interações específicas | grade/audit/workflow por data-* | PARCIAL |
| Erro execução | poucos mecanismos de fallback UI | RISCO |
| CSS | tokens + escopos + regras globais | PARCIAL |
| Tokens | contrato do tema reaproveitado | BASE_POSITIVA |
| Segurança HTML | escapers frequentes + raw IDs/workflow | LACUNA_CONDICIONAL |
| Testabilidade | funções puras testáveis; sem harness versionado original | LACUNA |

## Relações que não devem ser confundidas
- A grade do aluno e do servidor reutiliza efetivamente `renderGradePreview`; telas dos dois públicos são distintas por conteúdo e narrativa.
- Sidebar e abas no shell são **modos de navegação**, não os mesmos componentes de `tabbar` dos gerenciadores.
- `details/summary` dispensa JavaScript de abertura; `role=tab` exige teclado e painel correspondentes.
- Não há implementação de serviços/api/Workspaces no SHA; não inferir comportamento de autorização nem falha de dados operacionais.
