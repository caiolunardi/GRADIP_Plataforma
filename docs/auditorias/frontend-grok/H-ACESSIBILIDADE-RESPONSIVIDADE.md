# H — Acessibilidade e responsividade

**Não é declaração de conformidade WCAG.** Testes automatizados (axe, Lighthouse) e de teclado em Chromium cobrem parte dos critérios; leitores de tela, outros navegadores, dispositivos reais e usuários **não** foram testados (N). Resultado: o produto **não atende** WCAG 2.2 AA na amostra testada (falhas confirmadas em 1.4.3, 2.1.1, 2.4.2, 2.4.3, 2.5.3, 3.3.2).

## 1. Matriz executada

| Dimensão | Executado | Resultado |
|---|---|---|
| Larguras 320/360/390/480/768/1024/1440 | 19 rotas × 7 larguras × 2 temas = 266 execuções axe + overflow | 0 overflow de página; violações por rota em F |
| Estados (modais, abas, filtros vazios, modos da grade, modo Abas) | 15 estados × 2 temas × 390/1440 = 60 execuções | landmark-* em todos os modais; ver F |
| Zoom 200% e 400% (1280 px → 640 e 320 CSS px) | 19 rotas | 0 overflow; conteúdo e ações preservados (1.4.10 ✅ na amostra) |
| Espaçamento de texto WCAG 1.4.12 | todas as rotas | Truncamento de código/aba nos cards da grade (GUX-031) |
| Alvos de ponteiro 2.5.8 | todas as rotas | < 24 px apenas checkboxes 19×19 em rótulos clicáveis (exceção aplicável) ✅ |
| Teclado | 35 verificações (script 02) + 11 jornadas (08) | Ver §3 |
| Temas claro/escuro/sistema | todas as execuções em claro e escuro; sistema via `colorScheme` (K21) | Contraste falha em ambos, em componentes diferentes |
| Movimento reduzido | `reducedMotion: reduce` | CSS neutraliza animações ✅; rolagem por script continua animada (GUX-039) |
| Leitores de tela (NVDA, VoiceOver, TalkBack) | NAO_EXECUTADO | GUX-008 fica PROVÁVEL |
| Firefox, Safari, dispositivos reais, orientação | NAO_EXECUTADO | — |

## 2. Regras axe violadas (agregado, 326 execuções)

| Regra | Impacto | WCAG | Execuções | Nós | Achado |
|---|---|---|---|---|---|
| color-contrast | serious | 1.4.3 | 53 | 567 | GUX-009 |
| label-content-name-mismatch | serious | 2.5.3 | 42 | 338 | GUX-011 |
| scrollable-region-focusable | serious | 2.1.1 | 28 | 28 | GUX-012 |
| landmark-unique | moderate | best-practice | 30 | 46 | GUX-002 |
| landmark-no-duplicate-banner / -contentinfo | moderate | best-practice | 16 / 16 | 16 / 16 | GUX-002 |
| empty-table-header | minor | best-practice | 18 | 18 | GUX-034 |

"Incompletos" (exigem revisão humana): color-contrast em 2.732 nós/218 execuções (sobretudo texto sobre gradiente/transparência — analisado manualmente nos casos de GUX-009) e aria-prohibited-attr em 138 nós (GUX-032).

## 3. Teclado e foco (síntese dos scripts 02 e 08)

| Aspecto | Resultado |
|---|---|
| Skip link "Pular para o conteúdo" | ✅ move foco para `main#main-content` (K01) |
| Foco visível | ✅ `outline: 3px solid` via `:focus-visible` em todas as paradas amostradas. Os 4 registros "SEM INDICADOR" do K02 são artefatos do script (foco fora do documento ao dar a volta; segmentos internos de `input[type=time]`) — verificados manualmente |
| Ordem de foco | ⚠️ sidebar antes do cabeçalho (ordem do DOM) |
| Foco após re-render | ❌ BODY em abas, grade, auditoria, fluxo, remover linha, navegação por card (GUX-001) |
| Modal | ⚠️ foco inicial e retorno ✅, ESC ✅, backdrop ✅; sem contenção, sem inert, fundo rola (GUX-002) |
| Navegação SPA | ❌ título fixo, sem anúncio (GUX-003) |
| Abas | ❌ sem setas/roving tabindex/tabpanel (GUX-004) |
| Regiões roláveis | ⚠️ grade semanal ✅; tabelas e corpo do modal ❌ (GUX-012) |
| Categorias da sidebar (`details`) | ✅ Espaço/Enter abrem; ⚠️ exclusivas — item ativo some (GUX-026) |

## 4. Contraste — cálculos próprios (fórmula de luminância relativa WCAG 2.x)

| Par | Razão | Uso | Exigido | Situação |
|---|---|---|---|---|
| branco / #3b82f6 (`.gp-calor-n3`, claro; cor computada) | 3,68 | texto 13 px/800 | 4,5 | ❌ |
| branco / #286db4 (`.gp-calor-n3`, escuro) | 5,33 | idem | 4,5 | ✅ |
| branco / #2d8ad1 (início do gradiente `.aud-head`, escuro) | 3,71 | texto 13 px | 4,5 | ❌ (PROVÁVEL — depende da posição) |
| branco / #097b91 (fim do gradiente) | 4,94 | idem | 4,5 | ✅ |
| branco / #c34b91 (`.gp-modal-action` livre) | 4,43 | botão | 4,5 | ❌ |
| #a6efc9 / branco (status-dot) | 1,33 | não textual, redundante | 3 | ❌ baixa (GUX-010) |
| #d8dee4 / branco (`--gradip-border`) | 1,36 | bordas decorativas de cards | — | informativo (abas usam também cor de texto/indicador) |
| placeholder claro | 3,87 | dica com label presente | recomendável 4,5 | ⚠️ |
| btn-primary claro / escuro | 7,97 / 5,10 | — | 4,5 | ✅ |
| texto muted claro / escuro | 5,04 / 8,78 | — | 4,5 | ✅ |

## 5. Responsividade

- Layout fluido sem overflow de página em todas as larguras/zoom (LUX-060 ✅ na amostra).
- Tabelas: rolagem horizontal interna; só a grade semanal é acessível por teclado (GUX-012). A grade oferece agenda como alternativa móvel (bom).
- ≤ 790 px: navegação antes do cabeçalho, rolagem horizontal sem indicação, cabeçalho ~230 px, chip "Dados fictícios" oculto (GUX-026, GUX-017).

## 6. O que preservar

Skip link, `main` focável, foco visível de 3 px, retorno de foco do modal, ESC, região rolável nomeada da grade, `caption` do mapa de calor, agenda móvel, tokens com bom contraste para texto base, neutralização CSS de animações sob `prefers-reduced-motion`.
