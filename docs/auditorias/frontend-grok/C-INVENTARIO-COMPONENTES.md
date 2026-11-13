# C — Inventário de componentes

"Componente" aqui é qualquer unidade de UI com responsabilidade própria, mesmo que implementada como função de string. Reuso = número de páginas/módulos que a consomem (leitura de código). Existência de um helper não implica reutilização de qualidade (LUX-011/023).

| ID | Componente | Fonte (arquivo e linha) | Consumidores | Reuso | Contrato documentado | Duplicatas/variantes |
|---|---|---|---|---|---|---|
| CMP-01 | Shell (skip link, sidebar, cabeçalho, main, rodapé, toast) | src/pages/render.js L21–59; main.js L27–31 | todas as rotas | global | não | — |
| CMP-02 | Item de navegação + categorias `<details name>` | render.js L21–59; sidebar-categorias.css | shell (servidores com categorias; aluno com grupos) | global | não | aluno × servidores com marcação distinta |
| CMP-03 | Chip de natureza dos dados | render.js L47 | shell | global | não | `.gp-alerta` na grade (outro indicador) |
| CMP-04 | Seletor de tema | render.js L21–59; legacy-theme.js | shell | global | parcial (THEME_IMPLEMENTATION do DS) | — |
| CMP-05 | Alternador sidebar/abas | render.js L21–59; main.js L121–206 | shell | global | não | — |
| CMP-06 | Toast (região viva) | render.js L58; main.js L79–85 | formulários, fluxo, gerenciadores | global | não | — |
| CMP-07 | Diálogo modal | render.js L174–184; main.js L65–78; grade-preview.js L154–166 | Ajuda, Pessoa, Demonstração, Disciplina | 4 conteúdos | não (receita existe no DS) | ficha da grade com markup próprio |
| CMP-08 | Botão `button()` | render.js L9 (rótulo cru) | páginas genéricas | alto | não | grade-workflow-preview.js L35 (escapa) |
| CMP-09 | Nota `note()` | render.js L10 | páginas genéricas | médio | não | `.gp-alerta`, `.wf-*` avisos |
| CMP-10 | Painel `panel()` | render.js L11 | páginas genéricas | alto | não | `card()` do fluxo (L36) |
| CMP-11 | Etiqueta `tag()` | render.js L12–16 | pessoas, gerenciadores | médio | não | tag/chip do fluxo e selos da auditoria |
| CMP-12 | Abas `tabbar()` | render.js L18 | gerenciadores, diplomas, estrutura | 4 páginas | não | aud-tabs (auditoria), grupos aria-pressed (grade), wf-steps (fluxo) |
| CMP-13 | Tabela `table()` + `.table-scroll` | render.js L19 | pessoas, diplomas, estrutura, gerenciadores | médio | não | `.wf-table-scroll`, `.aud-table-wrap`, `.gp-quadro-scroll` (único com region/tabindex) |
| CMP-14 | Métricas | render.js (ex.: L116) | painéis, relatórios | médio | não | cards de resumo do fluxo |
| CMP-15 | Campo `renderField` | render.js L79–90 | 5 formulários | alto | não | campos do formulário docente (fluxo) |
| CMP-16 | Formulário multi-seção + progresso | render.js L91–102 | 5 formulários | alto | não | etapas do fluxo |
| CMP-17 | Linhas repetíveis | render.js L98; main.js L101–120, L195–196 | exclusão, trancamento parcial | 2 | não | — |
| CMP-18 | Filtro de lista (`data-searchable`) | main.js L86–100 | pessoas, servidores, gerenciadores, estrutura | 4 | não | busca da auditoria, busca do fluxo (`wf-search`) |
| CMP-19 | Card de aula | grade-preview.js L71–75 | grade semanal, agenda | 2 visões × 2 portais | não | mini-aula do fluxo (`wf-mini-lesson`) |
| CMP-20 | Grade semanal / agenda / mapa de calor | grade-preview.js L76–131 | grade, grade-aluno | 2 | parcial (docs/GRADE_HORARIA_PREVIA.md) | — |
| CMP-21 | Grupos de alternância (semestre/dia/visão) | grade-preview.js L134–153 | grade | 1 | não | ver CMP-12 |
| CMP-22 | Ficha da disciplina | grade-preview.js L154–166 | modal da grade | 1 | não | — |
| CMP-23 | Etapas e cards do fluxo da grade | grade-workflow-preview.js L35–147 | 4 rotas do fluxo | 4 | não | ver CMP-08/10/12 |
| CMP-24 | Formulário docente + validação | grade-workflow-preview.js L149–186 | fluxo-grade-docente | 1 | não | renderField |
| CMP-25 | Central de Auditoria (hero, origens, filtros, tabela, detalhe) | auditoria-preview.js L1–56 | auditoria | 1 | não | — |
| CMP-26 | Ícones | src/ui/icons.js, legacy-icons.js | todos | global | não | dois mapas |
| CMP-27 | Escape HTML | render.js L7; grade-preview.js L44; grade-workflow-preview.js L5; auditoria-preview.js | todos | — | não | 4 implementações |

## Síntese

- 27 unidades inventariadas; **0** com contrato completo conforme LUX-020 (objetivo, variações, propriedades, estado, semântica, interação, responsividade, temas, critérios de teste). O design system descreve receitas (modal, tema), mas o produto não as implementa por completo.
- Duplicações sem justificativa registrada: botão ×2 (contratos opostos de escape), painel/card ×2, abas ×4 padrões, tabela com rolagem ×4, filtro ×3, escape ×4.
- O padrão mais correto de região rolável (CMP-20, `.gp-quadro-scroll` com `role=region`, `tabindex=0`, `aria-label`) não é reutilizado pelos demais (GUX-012).
