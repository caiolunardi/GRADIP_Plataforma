# Arquitetura-alvo proposta para evolução frontend — NÃO IMPLEMENTAR EM P0

## Decisão tecnológica provisória

**Preservar Vite + JavaScript + CSS e os dois builds Cloudflare (A)**. Introduzir explicitamente contratos, limites de responsabilidades e suíte de testes (**elementos de B**). A mudança não é troca de paradigma nem promessa de menor custo sem comparação; é resposta aos achados CFUX. **Framework C não recomendado para a baseline atual**.

### Pontos a preservar

- Catálogo `catalog.js` com audiências e rotas; segmentação visual tem valor de UX, mas não autoriza.
- Renderizadores especializados de Grade, Workflow e Auditoria e estado em memória coerente com prévia.
- Delegação global de eventos sem listeners por linha, como confirmado por contagem estável após 20 navegações.
- Tokens semânticos GRADIP, variantes reais de marcas, tema Sistema/Claro/Escuro, skip link, `aria-current`, agenda mobile e tabela/heatmap de consulta.
- Cloudflare Workers servindo assets estáticos, sem acoplamento a framework específico, e scripts do legado Apps Script como fonte de negócio futura.

## Mapa-alvo lógico — pode ser implementado gradualmente sem mover arquivo agora

```text
Vite entry: aluno | servidores
  app/bootstrap
     ├─ router/hash + routeLifecycle
     ├─ shell (header, nav, main, footer, theme)
     ├─ ui-store por feature + guards para dirty state
     ├─ ui-kit (Dialog, Tabs, ToggleGroup, Field, Toast/Status, TableScroll, EmptyState)
     ├─ render-safe (HTML/text/attrs, escape por contexto, proibido raw de API)
     ├─ features/
     │    ├─ aluno/formularios (schema visual, sem enviar)
     │    ├─ servidor/pessoas + gerenciadores + diplomas + estrutura
     │    ├─ grade (renderers week/agenda/heatmap, filtros, sourceLabel)
     │    ├─ fluxo-grade (docente, secretaria, revisão, consolidação)
     │    └─ auditoria (filtros, detalhe, indicadores)
     ├─ adapters/
     │    ├─ fixtures (demonstrativo, sem dados pessoais)
     │    └─ services/contracts (interfaces futuras, sem URL/API agora)
     └─ error-boundary (estado de erro de UI, recuperação segura)
  design/
     ├─ tokens GRADIP (canônico do produto, não método LUX)
     ├─ base/layout
     └─ módulos com CSS escopado e exceções visuais documentadas
  tests/
     ├─ unit + component contract
     ├─ accessibility/keyboard/axe
     ├─ pages/viewport/zoom
     ├─ journeys/cenarios fictícios
     ├─ security/escape/URL
     └─ build/provenance
```

Essa árvore é **fronteira de responsabilidades**, não instrução para criar ou mover arquivos nesta P0.

## Contratos mínimos (proposta de engenharia, sem aprovar API concreta)

| Contrato | Responsabilidade e invariantes | Origem CFUX |
|---|---|---|
| `routeLifecycle` | canonicalizar URL; atualizar título/h1; transição/foco/anúncio, back/forward/scroll, erro coerente com destino | 001, 002, 023, 035 |
| `domUpdate` | preservar estado, foco, seleção, scroll em repaint; evitar atualizar formulário sujo sem contrato | 001, 007, 033 |
| `Dialog` | open/close(reason), id/aria-label, foco inicial e retorno, Tab contido, fundo inerte, scroll lock, sem landmarks duplicados | 002 |
| `Tabs` | tablist/tab/tabpanel/aria-controls, roving Tab, setas/Home/End, seleção consistente | 004 |
| `ToggleGroup` | aria-pressed e rótulo visível, selecionado, teclado nativo, não fingir tabs | 004, 024 |
| `Field/FormFeedback` | label, required real ou aviso de demonstração, hint/error associado, aria-invalid, dirty, validação de UI vs server | 005, 006, 007, 030 |
| `Toast/LiveRegion` | região viva sempre montada, textContent, anúncio validado; erro persiste no campo, não só toast | 008 |
| `ScrollableRegion/Table` | caption/headers, teclado/overflow, foco e estado vazio; leitura responsiva | 011, 020, 031 |
| `EmptyState` | distinguir base vazia, filtro 0, não encontrado, erro, sem permissão, ação limpar | 020, 021 |
| `safeHtml` | escape automático por contexto para dados; markup explícito confiável; URL/attrs validados; testes com fixtures negativas | 012 |
| `ThemePreference` | preference/system/resolved, evento storage e sincronia de select, sem segundo tema | 023 |
| `DataProvenance` | renderizar dados fictícios, reais não oficiais e oficiais de forma coerente, incluindo mobile; governo decide exposição | 015, 016 |
| `ErrorBoundaryUI` | se render lançar, manter shell e rota coerente, mostrar recovery sem detalhes internos; logging sanitizado futuro | 035 |
| `BuildManifest` | SHA e modo alvo verificáveis, lockfile/instalação determinística, check de beta e gatilho de rollback | 018 |

## Estratégia de CSS

Tokens visuais GRADIP continuam soberanos, não reescrever marca a partir de norma universal. O fato de existirem 42 seletores redefinidos não exige `@layer` imediato; primeiro inventariar dependência efetiva da cascata, testar os dois temas e migrar uma família por PR. `@layer`/lint é uma alternativa considerada, não requisito ratificado. Aceitar exceção de decoração somente com decisão humana de produto e evidência de contraste/reduced-motion.

## Sem backend agora

O futuro `services/contracts` é uma interface **vazia/proposta**: shape de data, error, loading, autorização (validação exclusivamente server-side), retry/cancelamento, idempotência e logs serão desenhados com a frente de dados quando autorizados. Não inventar endpoints, tokens, D1 tables, usuário ou regra acadêmica.

## Comparação A/B/C com gatilhos

| Dimensão | A contrato + testes | B modularização ampliada | C framework |
|---|---|---|---|
| Defeitos de foco/ARIA/escape | resolve com primitives + lifecycle | igual, API mais explícita | exige implementação mesmo em React/Vue |
| Custo e risco de migração | menor (módulos existentes) | moderado e incremental | maior, reescrita e possível alteração visual |
| Testabilidade | DOM+Playwright+axe + Node já comprovados pelo Grok | melhor com stores/controllers independentes | ecossistema amplo, mas novos contratos |
| Estado complexo futuro | exige cuidado, medir evolução | tipos e módulo por feature permitem escalar | reconciliação útil quando complexidade demandar |
| Desempenho atual | sem dívida medida que exija troca | não justificado ainda por perf | nenhum ganho líquido medido |
| Dependência externa | Vite e browser nativo | TypeScript/biblioteca leve opcional | framework/runtime e upgrades |
| Cloudflare Workers | mantém assets estáticos por modo | também | SPA estática possível; SSR mudaria infra |
| Reversibilidade | elevada se PR pequeno | média a alta por módulo | menor, mesmo com migração por ilhas |

**Regra para escalar a B:** estado de múltiplas features com contradições de sincronização, extensão de centenas de componentes, custos regressivos mensurados; introduzir JSDoc + `@ts-check` se uma prova de conceito constatar erros relevantes com custo pequeno. **Regra para C:** só depois de A/B com métricas reais de falha, custo de implementação comparativo e aprovação explícita.

## Gates futuros recomendados para P1 (dependem de decisão humana)

1. Contratos/especificações assinados para foco, modal, tabs, campo, tabela/rolagem, render seguro e estado vazio.
2. Testes de referência contra SHA baseline e novos testes de teclado/axe/visual, sem alterar fluxo de negócio.
3. PRs pequenos com matriz de consumidores afetados e rollback; cada primitive passa antes de páginas que a usam.
4. Critérios de segurança antes de API: nenhum sink de fonte externa, sem dados pessoais em preview sem política, CSP e validação server futura, build rastreável.
5. Acompanhamento de reflow 320…1440, zoom 200/400, temas, NVDA/VoiceOver quando viável, e performance com 52/500/5000 fixtures sintéticas.
6. Não rebatizar preview como sistema funcional por simples sucesso do teste do front.

**Não há nenhuma migração aprovada nesta P0.**
