# F — Auditoria de páginas (composição)

Cada rota foi carregada em 7 larguras (320–1440) × 2 temas com axe 4.14 (WCAG 2.0–2.2 A/AA + best-practice) e verificação de overflow (script 01), além de capturas e testes de teclado (02, 03, 08). "axe" abaixo = regras violadas e em quantas das 14 combinações largura×tema. Nenhuma rota teve overflow horizontal de página nem erro de console do app.

## Portal do aluno (7 rotas)

| Rota | h1 | axe (rota em estado inicial) | Composição e achados |
|---|---|---|---|
| painel-solicitacoes | Painel do Aluno | nenhuma | Primeira dobra móvel com métricas sem significado ("Simulado", "Centralizada"); menu antes do cabeçalho — GUX-026 |
| abertura-form | Pedido de Abertura de Habilitação | nenhuma (modal Ajuda: landmark-*) | Formulário multi-seção; obrigatoriedade só por "*", dicas não associadas, envio vazio "concluído", progresso com ARIA inválido, rolagem animada sob reduced motion — GUX-005, GUX-032, GUX-039, GUX-002 |
| exclusao-form | Exclusão de Disciplinas | nenhuma | Linhas repetíveis — GUX-033; perda ao navegar — GUX-006 |
| trancamento-parcial | Pedido de Trancamento Parcial de Matrícula | nenhuma | Idem exclusão |
| trancamento-total | Pedido de Trancamento Total de Matrícula | nenhuma | GUX-005, GUX-006 |
| colacao-form | Pedido de Colação de Grau | nenhuma | GUX-005 |
| grade-aluno | Grade Horária | label-content-name-mismatch 14/14; color-contrast 7/14 (escuro) | Três visões no DOM; chip de dados errado; cards com nome ≠ rótulo; contraste da natureza; truncamento com espaçamento — GUX-011, GUX-009, GUX-017, GUX-030, GUX-031, GUX-036 |

## Portal de servidores (12 rotas)

| Rota | axe | Composição e achados |
|---|---|---|
| painel-servidores | nenhuma (modo Abas: label-content-name-mismatch; modal: landmark-*) | Busca sem estado vazio; ícones repetidos — GUX-022, GUX-027, GUX-011 |
| auditoria | empty-table-header 14/14; color-contrast 3/14 (claro) | h1 = h2; "Detalhar" ×14; hero em gradiente (3,71:1 no escuro); nav com aria-pressed — GUX-034, GUX-029, GUX-009, GUX-004, GUX-028 |
| pessoas | nenhuma (filtro vazio 390 px: scrollable-region-focusable; modal: landmark-*) | Estado vazio presente (bom); células com id/nome crus — GUX-013, GUX-012 |
| gerenciador-trancamento | nenhuma | Abas sem padrão APG e rótulo correto; linhas fabricadas quando a aba está vazia (render.js L110–122) — GUX-004, GUX-022 |
| gerenciador-habilitacoes | nenhuma | Idem |
| diplomas | nenhuma | Abas depois das listas; select Colação sem efeito; aria-label "Seções do gerenciador" — GUX-004, GUX-022 |
| estrutura | scrollable-region-focusable 8/14 (larguras estreitas) | Selects Habilitação/Obrigatoriedade sem efeito; período/créditos crus — GUX-022, GUX-012, GUX-013 |
| grade | label-content-name-mismatch 14/14; color-contrast 7/14 (escuro) | "Minha grade horária" em portal de servidores; mapa de calor n3 3,68:1 — GUX-029, GUX-009, GUX-011, GUX-017 |
| fluxo-grade | color-contrast 7/14 (claro); scrollable-region-focusable 14/14 | h1 = h2; busca sem estado vazio; ids crus — GUX-029, GUX-022, GUX-013, GUX-012 |
| fluxo-grade-docente | color-contrast 7/14 | Validação só em toast; duplo envio; IDs fixos — GUX-007, GUX-021 |
| fluxo-grade-revisao | color-contrast 7/14; landmark-unique 14/14 (`.wf-sidecol`) | h1 = h2; 5 sinks crus — GUX-029, GUX-013 |
| fluxo-grade-consolidacao | color-contrast 7/14 | Decisões sem confirmação (simuladas) — GUX-040 |

## Laboratório (modo padrão)

`#/inicio` (h1 "Painel GRADIP", título "GRADIP — Laboratório Beta"): 0 violações axe e 0 overflow em 390/1440 × claro/escuro (evidencias/07-laboratorio-inicio.json). Demais telas do laboratório reutilizam as mesmas rotas acima.

## Composição — observações transversais

1. **Hierarquia:** o shell define h1 e vários módulos repetem o mesmo texto em h2 (GUX-029).
2. **Indicador de dados:** chip do cabeçalho calculado uma vez e oculto no mobile, enquanto a grade tem um alerta próprio correto (`.gp-alerta`) — o alerta da página é a fonte confiável hoje (GUX-017).
3. **Consistência entre portais:** mesmo shell, mesma tipografia e tema; diferenças de navegação (categorias só em servidores) justificadas pelo número de módulos.
4. **Mobile:** reflow correto em todas as rotas; problemas são de prioridade de conteúdo e navegação, não de quebra de layout (GUX-026).
