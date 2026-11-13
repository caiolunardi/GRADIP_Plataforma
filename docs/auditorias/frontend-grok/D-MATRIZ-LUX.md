# D — Matriz LUX (60 requisitos)

Norma: `caiolunardi/Context` @ `1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`, `lunaris-dev/v1/FRONTEND_UX_STANDARD.md` (v1.0, ratificada por DEC-003). Produto: GRADIP @ `4ed21cf`.

Legenda de verificação: **TESTADO** (execução automatizada ou manual registrada em N) · **INSPEÇÃO** (leitura de código/docs/capturas, sem execução específica) · **NÃO TESTADO** (NAO_EXECUTADO, com motivo) · **N/A** (não aplicável ao protótipo, com motivo).
Resultado: CONFORME · PARCIAL · NÃO CONFORME · INDETERMINADO. "Conforme" vale apenas para a amostra verificada; não é declaração de aderência WCAG nem homologação.

| LUX | Nível | Verificação | Resultado | Base / achados |
|---|---|---|---|---|
| 001 | OBR | INSPEÇÃO | INDETERMINADO | Menus por tarefa no aluno; servidores por módulo de processo. Sem teste com usuários (LUX-105) |
| 002 | OBR | TESTADO | NÃO CONFORME | 4 padrões de abas, 2 botões com contratos opostos — GUX-004, GUX-014 |
| 003 | OBR | INSPEÇÃO | NÃO CONFORME | Sem requisitos/testes de acessibilidade no repositório — GUX-020 |
| 004 | OBR | TESTADO | NÃO CONFORME | Controles sem efeito, rotas silenciosas, perda de dados, erro de render silencioso — GUX-006, GUX-022, GUX-023, GUX-041 |
| 005 | REC | INSPEÇÃO | PARCIAL | Primeira dobra móvel pouco útil — GUX-026 |
| 006 | OBR | INSPEÇÃO | PARCIAL | Produto não alega conformidade; texto de contexto do formulário afirma "componentes compartilhados" sem prova (render.js L91–102) |
| 010 | OBR | INSPEÇÃO | PARCIAL | main.js mistura estado, rota, foco e feedback; regras do fluxo no cliente são de usabilidade (adequado ao protótipo) — B §3 itens 1, 4 |
| 011 | OBR | INSPEÇÃO | NÃO CONFORME | GUX-014 |
| 012 | OBR | INSPEÇÃO | NÃO CONFORME | Padrão correto de região rolável não reutilizado; IDs fixos — GUX-012, GUX-021 |
| 013 | OBR | INSPEÇÃO | CONFORME | Nenhum framework imposto; recomendação desta auditoria preserva Vite/JS (K) |
| 014 | OBR | INSPEÇÃO | PARCIAL | Sem lockfile, reversão de dependências impossível — GUX-019 |
| 020 | OBR | INSPEÇÃO | NÃO CONFORME | 0 de 27 componentes com contrato — C, GUX-020 |
| 021 | OBR | TESTADO | PARCIAL | Tokens fiéis ao DS; 82 cores literais, 42 seletores redefinidos e gradientes em módulos — GUX-009, GUX-028, GUX-044 |
| 022 | OBR | TESTADO | PARCIAL | Foco/hover/selecionado ok; erro e processamento incompletos; reduced motion em JS — GUX-007, GUX-008, GUX-039 |
| 023 | OBR | INSPEÇÃO | NÃO CONFORME | GUX-004, GUX-014 |
| 030 | OBR | TESTADO (automático + teclado) | NÃO CONFORME | Falhas em 1.4.3, 2.1.1, 2.4.2, 2.4.3, 2.5.3, 3.3.2. Leitores de tela NÃO TESTADOS |
| 031 | OBR | TESTADO | NÃO CONFORME | GUX-002, GUX-004, GUX-032, GUX-034 |
| 032 | OBR | TESTADO | NÃO CONFORME | GUX-001, GUX-002, GUX-003, GUX-012 (skip link e foco visível conformes) |
| 033 | OBR | TESTADO | NÃO CONFORME | GUX-009, GUX-010 |
| 034 | OBR | TESTADO | CONFORME (amostra) | Alvos < 24 px só em checkboxes dentro de rótulo clicável (exceção aplicável) — 03 |
| 035 | OBR | TESTADO | PARCIAL | Reflow 200%/400% sem overflow; espaçamento trunca grade; tabelas sem estratégia de teclado — GUX-031, GUX-012 |
| 036 | OBR | TESTADO | PARCIAL | axe + Lighthouse + teclado executados; leitores de tela NÃO TESTADOS |
| 040 | OBR | INSPEÇÃO | PARCIAL | Abreviações ("Secretaria Dept."), "Minha grade" no portal de servidores — GUX-029 |
| 041 | OBR | TESTADO | NÃO CONFORME | Título fixo; item ativo oculto — GUX-003, GUX-026 |
| 042 | OBR | TESTADO | NÃO CONFORME | GUX-004, GUX-042 |
| 043 | REC | TESTADO | PARCIAL | Categorias exclusivas ocultam item ativo — GUX-026 |
| 044 | COND | TESTADO | PARCIAL | Modo abas preserva navegação e persiste; estado não exposto; painel suspenso não fecha — GUX-025, GUX-011, GUX-042 |
| 050 | OBR | TESTADO | NÃO CONFORME | GUX-005 |
| 051 | OBR | TESTADO | NÃO CONFORME | GUX-005, GUX-007 |
| 052 | OBR | TESTADO | NÃO CONFORME | GUX-006 (rascunho persistente depende de política — requisito futuro) |
| 053 | COND | TESTADO (parcial) | PARCIAL | Limpar sem confirmação; decisões administrativas simuladas sem confirmação/desfazer — GUX-006, GUX-040 |
| 054 | OBR | TESTADO | PARCIAL | Mensagens honestas ("nenhum pedido foi enviado"); indicador de natureza dos dados errado — GUX-017 |
| 055 | COND | TESTADO | NÃO CONFORME (UI) | Duplo envio aceito no fluxo — GUX-007. Idempotência de backend: N/A (sem backend) |
| 060 | OBR | TESTADO | CONFORME (amostra) | 0 overflow de página em 266 execuções (19 rotas × 7 larguras × 2 temas) e após redimensionar; visão padrão da grade não se readapta (GUX-043, baixa) |
| 061 | REC | TESTADO | PARCIAL | 7 larguras e 2 temas + sistema; orientação e conteúdo longo NÃO TESTADOS |
| 062 | OBR | TESTADO | NÃO CONFORME | Chip de natureza dos dados oculto ≤ 790 px — GUX-017 |
| 063 | COND | TESTADO | PARCIAL | Grade com região nomeada e agenda móvel; tabelas sem teclado — GUX-012 |
| 070 | REC | TESTADO (laboratório) | CONFORME em laboratório | LCP 1,1–1,2 s (móvel simulado), CLS 0, TBT ≤ 100 ms; INP proxy ≤ 64 ms. Campo NÃO TESTADO |
| 071 | OBR | TESTADO | PARCIAL | GUX-030, GUX-018, GUX-038 (sem impacto mensurável hoje) |
| 072 | OBR | N/A | — | Sem operações assíncronas no protótipo; requisito futuro com backend |
| 073 | OBR | INSPEÇÃO | PARCIAL | Esta auditoria separa laboratório/campo (I); produto não tem medição de campo |
| 080 | OBR | TESTADO | NÃO CONFORME (contrato) | GUX-013 (sem vetor explorável hoje) |
| 081 | OBR | N/A | — | Sem backend; registrado como requisito futuro — GUX-018 |
| 082 | OBR | TESTADO | PARCIAL | localStorage guarda só preferências (tema, layout); nomes reais de docentes publicados — GUX-016 |
| 083 | OBR | TESTADO | CONFORME (amostra) | Sem segredos/URLs externas nos bundles; 0 erros de console do app |
| 090 | OBR | INSPEÇÃO | PARCIAL | Métricas sem significado na primeira dobra; títulos duplicados — GUX-026, GUX-029 |
| 091 | OBR | TESTADO | NÃO CONFORME | "Detalhar" ×14, nomes ≠ rótulos — GUX-034, GUX-011 |
| 092 | COND | TESTADO | CONFORME (amostra) | Modal de Ajuda nos formulários |
| 093 | OBR | TESTADO | NÃO CONFORME | GUX-022, GUX-023, GUX-041 |
| 100 | OBR | INSPEÇÃO | NÃO CONFORME | GUX-020 |
| 101 | OBR | TESTADO | — (aplicado) | Ver F |
| 102 | OBR | TESTADO | — (aplicado) | Ver G: as 22 jornadas da seção 9; jornadas com backend NÃO TESTADAS (inexistente) |
| 103 | OBR | INSPEÇÃO | PARCIAL | Auditoria registra SHA/ambiente; produto sem SHA publicado — GUX-037 |
| 104 | OBR | INSPEÇÃO | NÃO CONFORME | Sem seleção de testes por risco no produto — GUX-020 |
| 105 | REC/COND | NÃO TESTADO | INDETERMINADO | Sem usuários representativos nesta rodada |
| 110 | OBR | TESTADO | PARCIAL | Rótulos "Protótipo visual"/"Dados fictícios" existem, mas indicador errado — GUX-017 |
| 111 | OBR | INSPEÇÃO | NÃO CONFORME | Desvios do DS sem exceção registrada — GUX-028 |
| 112 | OBR | — | aplicado | Severidades desta auditoria seguem LUX-112 |
| 113 | OBR | — | aplicado | Este documento é autochecagem de executor + auditoria independente pendente; não é aceite nem publicação |
| 114 | OBR | — | aplicado | Propostas em M; norma não alterada |

## Contagem (calculada a partir da tabela)

- Verificação: TESTADO 36 · INSPEÇÃO 18 · NÃO TESTADO 1 (105) · N/A 2 (072, 081) · aplicados ao método desta auditoria 3 (112, 113, 114). Total 60.
- Resultado: NÃO CONFORME 24 · PARCIAL 21 · CONFORME na amostra/laboratório 6 · INDETERMINADO 2 · N/A 2 · aplicado (101, 102, 112, 113, 114) 5. Total 60.
- Cobertura aplicável: 58 requisitos aplicáveis (60 − 2 N/A); 54 com verificação executada ou por inspeção (93%); 1 não testado; 3 são requisitos sobre o próprio processo de auditoria.
