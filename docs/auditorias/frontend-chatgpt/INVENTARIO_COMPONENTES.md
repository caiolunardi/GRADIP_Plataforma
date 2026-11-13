# C — Inventário de componentes/padrões lógicos

**Método:** inspeção de `src/pages/render.js`, módulos especializados, `src/ui` e CSS; consumidores medidos em **rotas lógicas**, não contagem de montagem no browser. `C-XX` identifica também padrões inline sem arquivo próprio; isso **não** lhes confere qualidade de biblioteca. Estados apenas os declarados no código. Sem validação de interação por engine de layout.

| ID | Componente/padrão | Arquivo:linha | Consumidores | Contrato atual | Estados presentes | Dependências | Semântica | Risco/observação | LUX |
|---|---|---|---|---|---|---|---|---|---|
| C-01 | Shell global | src/pages/render.js:21-59 | 20 | renderShell(state,body); rota e audience | base, tema, sidebar/abas | main.js, catalog.js | aside/nav/main/footer; skip link | foco SPA (GUX-003) | LUX-010/020/032 |
| C-02 | Cabeçalho/marcas | render.js:44-52; public/assets/*.svg | 20 | rótulo por perfil | claro/escuro | legacy-theme.js/css | header; img alt | resolução de marcas sem filtros | LUX-021/030 |
| C-03 | Sidebar/links | render.js:26-43; styles.css; sidebar-categorias.css | 19 | menus perfil; aria-current | ativo/inativo, scroll | catalog.js, routes.js | nav com links | foco após rota (GUX-003) | LUX-040/042 |
| C-04 | Accordion categorias | render.js:34-39; sidebar-categorias.css | 12 | details(name=gradip-servidor-menu) | open/closed/active | perfisDemo.menus | details/summary nativos | teclado real não testado | LUX-031/042 |
| C-05 | Abas de navegação global | render.js:49; main.js:175-181; styles.css | 19 | state.navMode persistido | sidebar/tabs | localStorage | links permanentes | contrato visual não isolado | LUX-044/020 |
| C-06 | Rodapé e rótulo beta | render.js:54-58 | 20 | mensagens estáticas | único | shell | footer/beta-label | adequado ao escopo demonstrativo | LUX-090/110 |
| C-07 | Seletor de tema | render.js:48; legacy-theme.js | 20 | GradipTheme.preference | system/light/dark | localStorage, matchMedia | label+select | sincronia entre abas (GUX-015) | LUX-021/022 |
| C-08 | Botões gerais | render.js:9-11; styles.css | 10+ | button(label,action,type,extra) | primary/secondary/outline | main.js data-action | button nativo | contrato attrs como string (GUX-007) | LUX-011/022 |
| C-09 | Ícones SVG | src/ui/icons.js; legacy-icons.js | 20 | icon(name,size) | múltiplos desenhos | legacyIcons | svg decorativo; aria-hidden a conferir | nome SVG sem props tipadas | LUX-020/030 |
| C-10 | Campo compartilhado | render.js:79-90 | 5 formulários + diplomas | renderField(field,scope,index) | input,select,textarea,file,checkbox | catalog.js | label; ids gerados | required e erros (GUX-005) | LUX-050/051 |
| C-11 | Checkbox/declaração | render.js:83; catalog.js:6 | 4 formulários | checkbox com label em volta | marcado/desmarcado | renderField | label nativo | obrigatoriedade só visual | LUX-050/054 |
| C-12 | Upload ilustrativo | render.js:87; catalog.js:7 | 1 formulário | file; nenhum upload | seleção local | renderForm | input file nativo | campo real aceito, mas envio desabilitado | LUX-050/082 |
| C-13 | Navegação de seções | render.js:94; main.js:202-204 | 5 formulários | scroll-section sec-N | navegação por scroll | renderForm | button nativo; sem estado etapa | animação e orientação | LUX-041/032 |
| C-14 | Painel/Card | render.js:11,60-64; styles.css | 10+ | panel(title,subtitle,body,actions) | normal/card | renderPage | section/header/h2 | HTML sem escape na API interna | LUX-011/020 |
| C-15 | Métricas/badges | render.js:12-17; grade/audit/workflow módulos | 8+ | metrics(values), tag(status), chips | info,ok,warning | CSS semântico | texto visível | padrões separados por domínio | LUX-002/021 |
| C-16 | Tabela com scroll | render.js:19; styles.css:121-130 | 4+ | table(columns,rows) | normal e filtrada | renderPeople/Manager/Curriculum | table+thead | caption/scope não universal | LUX-031/063 |
| C-17 | Filtros gerais | render.js:103-155; main.js:86-100 | 5+ | data-filter, data-filter-select | vazio/com dados | delegação main.js | label+input/select | ausência de empty em manager | LUX-050/093 |
| C-18 | Abas gerenciais | render.js:18; main.js:207-212 | 4 | tabbar(items,current) | selected/unselected | state.tab | role tablist/tab | GUX-002 | LUX-031/032 |
| C-19 | Modal genérico | render.js:174-184; main.js:65-77 | 5+ jornadas | renderModal(kind,id) | open/close/Escape | main.js | aria-modal dialog | sem foco contido (GUX-001) | LUX-032 |
| C-20 | Toast/notificações | render.js:58; main.js:79-85 | 5+ | toast(message) | visible/hidden | timer global | role=status, live=polite | erro não apontado no campo | LUX-022/051 |
| C-21 | Estado vazio/filtro | render.js:106,117-121; auditoria-preview.js:52 | 3+ | mensagens por caso | vazio, filtrado | filterCurrentPage | parágrafos | GUX-008/009/016 | LUX-093 |
| C-22 | Grade filtros e semestres | grade-preview.js:133-153 | 2 | grade state ref/semestre/tipo/dia | selected, no results | gradeDefaults/Filtrada | buttons aria-pressed; selects | foco após pintura (GUX-004) | LUX-022/032 |
| C-23 | Grade semanal/agenda | grade-preview.js:70-94 | 2 | renderGradePreview | week/agenda | calcular/ordenar | button aulas, region scroll | layout real não ensaiado | LUX-060/063 |
| C-24 | Mapa de calor principal | grade-preview.js:94-132 | 2 | calcularMapaCalor/lista | zero/selected/pico | state.grade.heatSlot | table caption/th; aria-pressed | custo de reconstrução | LUX-063/071 |
| C-25 | Modal disciplina | grade-preview.js:154-166 | 2 | renderGradeModal({id,gradeRef}) | found/not-found | localizarDisciplina | dialog; dl | modal herda GUX-001 | LUX-032/093 |
| C-26 | Navegação quatro etapas | grade-workflow-preview.js:38-44 | 4 | header(view,desc) | active/inactive | fluxoViews | nav e aria-current | foco SPA | LUX-041/042 |
| C-27 | Ficha docente | grade-workflow-preview.js:83-110 | 1 | state + runGradeFlowAction | draft/submitted/errors | FormData e estado memória | form/labels | campo sujo e feedback (GUX-006/014) | LUX-050/052 |
| C-28 | Conferência/checklist | grade-workflow-preview.js:112-129 | 1 | selected review | pending/checked | state.disciplines | botões/alertas | status apenas em memória | LUX-022/053 |
| C-29 | Mini-grade colaborativa | grade-workflow-preview.js:45-65 | 4 | miniGrade(list) | ocupado/vazio | state.disciplines | div com title visual | alternativa textual limitada | LUX-063 |
| C-30 | Heatmap colaborativo | grade-workflow-preview.js:58-66 | 2 | heatmap(list) | intensidade/zero | state.disciplines | div com title | verificar navegação por leitor tela | LUX-031/063 |
| C-31 | Tabela de secretaria | grade-workflow-preview.js:69-82 | 1 | secretaria(state) | teóricas/práticas/filtro | state.group | table nativa | vazio pós-filtro (GUX-016) | LUX-093 |
| C-32 | Cards de consolidação | grade-workflow-preview.js:130-140 | 1 | consolidacao(state) | pronta/pendências | departments | table e botões | ações não são backend real | LUX-054/110 |
| C-33 | Central auditoria | auditoria-preview.js:41-55 | 1 | renderAuditPreview(state) | filter/list/detail | makeAuditPreviewState | nav/table/dl | rerender frequente GUX-012 | LUX-071/093 |
| C-34 | Detalhes antes/depois | auditoria-preview.js:36-40 | 1 | details(event) | found/none | eventosDemo | dl e pares | não captura dados reais | LUX-082/090 |
| C-35 | Grupo indicadores/barras | auditoria-preview.js:35,49,53 | 1 | card/counts | variável | events | texto+bar visual | necessita contraste/browser | LUX-033/063 |

## Rotas e páginas consumidoras

| Público | ID da rota | Nome | Tipo renderizado |
|---|---|---|---|
| laboratorio | `inicio` | Painel GRADIP | `home` |
| aluno | `painel-solicitacoes` | Painel de Solicitações | `requests` |
| aluno | `abertura-form` | Pedido de Abertura de Habilitação | `form` |
| aluno | `exclusao-form` | Exclusão de Disciplinas | `form` |
| aluno | `trancamento-parcial` | Pedido de Trancamento Parcial de Matrícula | `form` |
| aluno | `trancamento-total` | Pedido de Trancamento Total de Matrícula | `form` |
| aluno | `colacao-form` | Pedido de Colação de Grau | `form` |
| servidor | `pessoas` | Comunidade IPUSP — Gerenciador de Pessoas | `people` |
| servidor | `gerenciador-habilitacoes` | Gerenciador de Abertura de Habilitações | `manager` |
| servidor | `gerenciador-trancamento` | Gerenciador de Trancamento Total | `manager` |
| servidor | `diplomas` | Gerenciador de Emissão de Diplomas | `diplomas` |
| servidor | `painel-servidores` | Painel dos Servidores | `servers` |
| servidor | `estrutura` | Estrutura Curricular | `curriculum` |
| servidor | `grade` | Grade Horária Visual | `timetable` |
| aluno | `grade-aluno` | Grade Horária | `timetable` |
| servidor | `auditoria` | Central de Auditoria | `audit-preview` |
| servidor | `fluxo-grade` | Painel da Secretaria Departamental | `grade-workflow` |
| servidor | `fluxo-grade-docente` | Preenchimento pelo Docente | `grade-workflow` |
| servidor | `fluxo-grade-revisao` | Conferência e Ratificação | `grade-workflow` |
| servidor | `fluxo-grade-consolidacao` | Consolidação da Grade Horária | `grade-workflow` |

## Ausentes ou não separados em unidade reutilizável
- Breadcrumb estruturado: **não localizado** na base; `page-heading` tem marcador de seção, mas não é breadcrumb.
- Componente genérico de carregamento/skeleton: não localizado; coerente com prévia síncrona, obrigação futura para rede.
- Validação de formulário/erros por campo: não implementada como componente universal; a ficha docente usa toast sem associação de erro.
- API formal de contrato/versionamento e teste de componente: não encontrada em `src/ui` (que contém apenas ícones).
- Calendar/agenda especializado da Grade existe, mas não é um calendário genérico da plataforma.

## Duplicação relevante e generalização seletiva
- **Centralizar comportamento** de diálogo, campos/erros, tratamento de estado vazio e abas APG.
- **Reavaliar convergência visual** de `panel/card`, `metrics/stat`, `tag/chip` sem perder nuances do domínio.
- **Preservar especialização** da grade semanal, mini-grade de workflow, mapas de concentração e diff de auditoria, pois não são intercambiáveis apenas por parecerem semelhantes.
- Ficha recomendada para cada C-XX: API com props tipadas/documentadas, estados, teclado/toque, foco, escape por contexto, temas, comportamento mobile, versões e testes. Falta implementação dessa receita, não necessariamente uma biblioteca externa.
