# E — Auditoria de componentes

Critérios por componente: semântica, teclado/foco, estados (LUX-022), contraste/tema, responsividade, segurança de renderização, contrato/teste. Resultado: ✅ conforme na amostra testada · ⚠️ parcial · ❌ não conforme · — não aplicável · NT não testado. Detalhes nos achados (ACHADOS.md).

| Componente | Semântica | Teclado/foco | Estados | Contraste/tema | Responsivo | Render seguro | Contrato/teste | Achados |
|---|---|---|---|---|---|---|---|---|
| CMP-01 Shell | ⚠️ aside antes do header; landmarks ok fora do modal | ✅ skip link; ❌ foco pós-rota | — | ✅ | ⚠️ cabeçalho alto no mobile | ✅ | ❌ | GUX-003, GUX-026 |
| CMP-02 Navegação | ✅ aria-current | ⚠️ item ativo oculto ao abrir outra categoria | ✅ ativo | ⚠️ status-dot | ⚠️ rolagem horizontal sem affordance | ✅ | ❌ | GUX-026, GUX-027, GUX-010, GUX-042 |
| CMP-03 Chip de dados | ✅ | — | ❌ desatualizado | ✅ | ❌ oculto ≤ 790 px | ✅ | ❌ | GUX-017 |
| CMP-04 Tema | ✅ label + select nativo | ✅ | ⚠️ não sincroniza o controle | ✅ claro/escuro/sistema testados | ✅ | ✅ | ⚠️ | GUX-024 |
| CMP-05 Alternador layout | ❌ sem aria-pressed | ✅ | ⚠️ | ✅ | ✅ | ✅ | ❌ | GUX-011, GUX-025 |
| CMP-06 Toast | ⚠️ role=status oculto antes do texto | — | ⚠️ some em 4,5 s | ✅ | ✅ | ✅ textContent | ❌ | GUX-008 |
| CMP-07 Modal | ❌ landmarks internos | ❌ sem trap/inert; ✅ ESC e retorno | ✅ | ✅ | ⚠️ `.modal-body` rolável sem foco | ✅ | ❌ | GUX-002, GUX-012 |
| CMP-08 Botão | ✅ `<button type=button>` | ✅ | ✅ foco visível 3 px | ✅ btn-primary 7,97/5,10 | ✅ | ❌ rótulo cru | ❌ | GUX-013, GUX-014 |
| CMP-10 Painel/Card | ✅ | — | — | ✅ | ✅ | ❌ título cru | ❌ | GUX-013, GUX-029 |
| CMP-12 Abas | ⚠️ tablist sem tabpanel/controls; rótulo fixo | ❌ sem setas; foco perdido | ✅ selecionado | ✅ | ✅ | ✅ | ❌ | GUX-004, GUX-001 |
| CMP-13 Tabela | ⚠️ caption/th variáveis | ❌ rolagem sem teclado | ⚠️ vazio ausente | ✅ | ⚠️ rolagem horizontal | ❌ células cruas em pessoas/diplomas/estrutura | ❌ | GUX-012, GUX-013, GUX-022 |
| CMP-15 Campo | ⚠️ label ok; dica não associada | ✅ | ❌ sem erro/required | ⚠️ placeholder 3,87:1 (há label) | ✅ | ✅ | ❌ | GUX-005 |
| CMP-16 Formulário | ⚠️ progresso com ARIA inválido | ⚠️ etapas não movem foco | ❌ envio vazio "concluído" | ✅ | ✅ | ✅ | ❌ | GUX-005, GUX-032, GUX-039 |
| CMP-17 Linhas repetíveis | ✅ | ❌ foco após remover | ⚠️ numeração | ✅ | ✅ | ✅ DOM API | ❌ | GUX-033 |
| CMP-18 Filtro | ✅ label | ✅ | ❌ vazio ausente em 4 páginas | ✅ | ✅ | ✅ | ❌ | GUX-022 |
| CMP-19 Card de aula | ❌ nome ≠ rótulo | ✅ foco retorna após modal | ✅ | ❌ natureza/livre | ⚠️ truncamento com espaçamento | ✅ | ❌ | GUX-011, GUX-009, GUX-031, GUX-028 |
| CMP-20 Grade/agenda/calor | ✅ região rolável nomeada; tabela com caption | ⚠️ célula ok; demais controles perdem foco | ✅ | ❌ n3 claro 3,68:1 | ✅ agenda no mobile | ✅ | ⚠️ | GUX-009, GUX-030, GUX-036, GUX-043 |
| CMP-21 Grupos de alternância | ✅ aria-pressed | ❌ foco perdido | ✅ | ✅ | ⚠️ rolagem interna no mobile | ✅ | ❌ | GUX-001, GUX-004 |
| CMP-23 Fluxo (cards/etapas) | ⚠️ h2 duplica h1; `wf-sidecol` landmark repetido | ❌ foco perdido | ⚠️ erros só em toast | ❌ 4,01–4,33:1 | ✅ | ❌ id/semestre/título crus | ❌ | GUX-007, GUX-009, GUX-013, GUX-021, GUX-029 |
| CMP-24 Formulário docente | ⚠️ sem aria-invalid | ❌ foco após enviar | ❌ duplo envio | ✅ | ✅ | ✅ campos digitáveis escapados | ❌ | GUX-007 |
| CMP-25 Auditoria | ❌ nav com aria-pressed; th vazio; "Detalhar" ×14 | ⚠️ busca ✅; Detalhar perde foco | ✅ vazio presente | ❌ aud-deny 4,47; hero escuro 3,71 | ✅ | ✅ | ❌ | GUX-034, GUX-009, GUX-004 |
| CMP-26 Ícones | ✅ decorativos | — | ❌ fallback silencioso | ✅ | ✅ | ✅ | ❌ | GUX-027 |
| CMP-27 Escape | — | — | — | — | — | ✅ cada cópia correta (U01) | ❌ 4 cópias | GUX-014 |

CMP-09, 11, 14, 22: sem achado próprio além dos transversais (escape em CMP-09/11 segue o padrão de CMP-08).

## Componentes a preservar

- Tokens de tema e `legacy-theme.js` (fiéis ao design system; claro/escuro/sistema persistem e acompanham o sistema operacional — K21).
- Skip link, `main#main-content tabindex=-1`, foco visível de 3 px (`:focus-visible`), retorno de foco do modal, ESC.
- Padrão de região rolável da grade semanal; tabela do mapa de calor com `caption`; agenda como alternativa móvel.
- Escape aplicado à entrada digitada pelo usuário (U04) e à Auditoria/Grade (U06/U07); linhas repetíveis via DOM API.
