# Contratos de componentes e estados — P1

**Regra:** contratos de comportamento comuns a rotas, independentemente de framework (LUX-011/020/022/023). Componentes especializados podem continuar especializados quando possuem vocabulário e lógica próprios. `ESPECIFICADO` não significa `IMPLEMENTADO`.

| API / componente | Estado P1 | Entrada e saída | Semântica / comportamento obrigatório | Provas de aceitação | Consumidores previstos |
|---|---|---|---|---|---|
| `esc(value)` | IMPLEMENTADO | unknown -> texto escapado | escapa & < > aspas; valor de domínio nunca em markup bruto | caso hostil + unit e 20 views | todas as features |
| `safeHtml(strings,...values)` | IMPLEMENTADO, NÃO MIGRADO | tag template -> string; todo placeholder texto | proíbe usar valor interpolado como URL/CSS/JS/atributo inteiro; sem HTML arbitrário | literal e payload sintético | novas primitivas P2 |
| `captureFocus` / `restoreFocus` | IMPLEMENTADO NO PAINT | DOM container -> snapshot/boolean | tenta ID, pares data-*, e ordinal como fallback; restaura seleção de texto; não devolve foco a elemento ausente | testes mock e browser filtros/abas/grade | todos paintPage |
| `routeTitle/applyRouteLifecycle` | IMPLEMENTADO | heading, audience, doc, moveFocus | título por rota e público; foco do main em mudança de rota, não em inicialização | teste Node/Playwright por rota + Back | Shell |
| `makePreviewUiState` | IMPLEMENTADO | dependências ilustrativas -> state | efêmero e sem autorização, central para futuras extrações | contratos unitários, navegação | Shell e 3 features |
| `renderSafely` | IMPLEMENTADO | render callback -> {html,ok} | exception => alerta genérico e recuperação de render, nunca expõe stack | erro sintético e browser | Shell |
| `renderViewFeedback` | IMPLEMENTADO API, NÃO USADO EM PÁGINAS | kind + mensagem -> HTML | empty, loading, error, success; status/alert; sucesso demo honesto | teste de HTML e campo, browser/AT na P2 | todos |
| `Dialog` | ESPECIFICADO PARA P2 | open(kind,id), close(reason) | foco inicial, Tab/Shift+Tab contidos, fundo inerte, scroll lock, Escape e retorno, hierarquia sem landmarks duplicados | Playwright/axe/AT 2 contextos | Ajuda/Pessoas/Grade |
| `Tabs` | ESPECIFICADO PARA P2 | items/selected/onChange | tablist/tab/tabpanel, IDs, aria-controls, tabindex roving, setas, Home/End | teclado e auditoria semântica | Gerenciadores, Diplomas, Estrutura |
| `ToggleGroup` | ESPECIFICADO PARA P2 | options/selected | botões aria-pressed, rótulo contextual, foco estável | botão semestre/dia/visão e Auditoria | Grade, Auditoria |
| `Field/FormFeedback` | ESPECIFICADO PARA P2 | label,type,required,hint,error,dirty | label/required/aria-describedby, erro persistente e correção, sem fingir envio real | 5 forms e docente, com dados fictícios | Aluno e Ficha docente |
| `ScrollableRegion/Table` | ESPECIFICADO PARA P2 | columns,rows,caption | cabeçalhos, nome e acesso por teclado em overflow, vazio explícito | 320/390/400%, teclado e axe | Pessoas/Diplomas/Estrutura/Workflow |
| `EmptyState` | ESPECIFICADO PARA P2 | zero, filtro vazio, erro, sem permissão | não inventar linha, indicar recuperação e anunciar quando necessário | filtros sem resultado | Gerenciadores/Grade/Workflow |
| `ThemePreference` | IMPLEMENTADO PARCIALMENTE | Sistema/Claro/Escuro + evento | tokens GRADIP existentes, select sincroniza mudança por aba da mesma origem | teste browser 2 abas e sistema | Shell |
| `DataSourceBadge` | ESPECIFICADO PARA P2 | cenário + proveniência | rótulo coerente com dados visíveis e disponível no mobile | 2027/1 vs 2026/2 e outros módulos | Shell e Grade |

## Critérios de aceitação por estado LUX-022

- `normal / hover / focus / active`: nome acessível coerente com rótulo, foco visível e ordem prevista.
- `selected`: atributo `aria-selected` somente em Tabs completos, `aria-pressed` em alternadores, `aria-current` em navegação de rota.
- `disabled`: controle realmente não dispara evento, e a justificativa é comunicada conforme caso.
- `loading`: indicador com `role=status`, estado `aria-busy` quando pertinente, cancelamento/retry planejados para API futura.
- `error`: erro associado ao contexto; evitar estado anterior com hash novo sem aviso.
- `success`: mensagem realista: no beta nunca afirma que requisição foi enviada/persistida.
- `empty`: diferenciar não há registros, filtro sem correspondência, erro e não autorizado.

## Prioridade de migração futura

P2-1 Dialog; P2-2 Tabs/ToggleGroup; P2-3 Field/feedback; P2-4 Tables/scroll/empty; P2-5 Grade e demais especializações. Quando uma primitive for alterada, testar todos os consumidores. Não transformar esta tabela em declaração de conformidade WCAG.
