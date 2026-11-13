# I — Desempenho, transferência e renderização

**Código-base:** `4ed21cf52095328140bd15440bcf4f613a2c1de6`. Métricas da norma LUX-070 (preferência pelo percentil 75 de campo): **LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1**. Nenhuma métrica de laboratório ou campo foi obtida; não estimar a partir de tamanho do fonte.

## Inventário de fonte (não bundle de produção)

Tamanhos consultados no Git tree da baseline, **bytes de fonte sem minificação e sem gzip/brotli**:

| Arquivo | Tamanho fonte indicado |
|---|---:|
| `src/main.js` | 12.162 B |
| `src/pages/render.js` | 24.636 B |
| `src/modules/catalog.js` | 12.201 B |
| `src/modules/routes.js` | 1.066 B |
| `src/modules/grade-preview.js` | 17.608 B |
| `src/modules/grade-2027-1-snapshot.js` | 7.816 B |
| `src/modules/grade-workflow-preview.js` | 22.137 B |
| `src/modules/auditoria-preview.js` | 11.198 B |
| `src/design/legacy-theme.js` | 3.164 B |
| `src/ui/icons.js` | 3.478 B |
| `src/ui/legacy-icons.js` | 6.315 B |
| `src/styles.css` | 19.352 B |
| `src/design/legacy-look.css` | 5.770 B |
| `src/design/legacy-theme.css` | 4.119 B |
| `src/design/grade-preview.css` | 18.796 B |
| `src/design/grade-workflow-preview.css` | 14.129 B |
| `src/design/auditoria-preview.css` | 5.506 B |
| `src/design/sidebar-categorias.css` | 3.851 B |

Nota: alguns sizes são do campo `size` retornado pela API GitHub na árvore, podendo diferir de `.length` JavaScript por multibyte UTF-8; não somar como bytes HTTP. Quatro marcas SVG ficam em `public/assets/`, também não representam necessariamente tráfego de rede no cache.

## Observações concretas

- **Inicialização:** imports estáticos de todos os módulos em `main.js:1-14`; o `MODE` fixa o público apenas em `main.js:22`. Deve-se medir se Vite elimina módulos específicos por público (não presumir). Grande parte do catálogo/preview compõe HTML por concatenação JS.
- **Atualizações:** `paintPage` substitui integralmente `.content-body` em `main.js:32-35`; ações de Grade e Auditoria reaplicam renderizações totais em vez de somente atualizar controles dependentes. A Auditoria faz isso a cada `input` em `main.js:213-218`. É custo arquitetural demonstrável, mas **tempo e impacto UX não medidos**.
- **Dados:** Grade 2027/1 tem snapshot importado; teste `gradeFiltrada` com `semestre=todos` retornou 52 disciplinas no baseline. A função `calcularMapaCalor` percorre 50 células (10 faixas × 5 dias) com múltiplos filtros e cria tabela HTML. Isso é pequeno no exemplo, não simula centenas/milhares de linhas.
- **Eventos:** delegação em document evita listeners específicos por item a cada repaint; não existe `removeEventListener` no controlador, mas como o shell vive até unload, isso **não é automaticamente vazamento**.
- **CSS:** tokens centrais e escopos ajudam; `auditoria-preview.css` tem grande sequência em uma linha, prejudicando rastreamento/cobertura, não provando lentidão.
- **Carregamento:** não há fetch de backend no beta, portanto sem latência de API real e sem estado de skeleton para testar. Autorização, idempotência e processamento são questões de implementação futura.
- **Separação do bundle:** candidato de melhoria apenas se volume/medição justificar. A simples escolha React não resolve bundle ou tempo de repaint por si só.

## Matriz de métricas

| Indicador | Valor medido | Status | Necessidade de prova |
|---|---|---|---|
| LCP lab aluno/servidor | nenhum | NAO_EXECUTADO | Lighthouse/Chrome com revision+CPU/rede |
| INP lab ou campo | nenhum | NAO_EXECUTADO | interações reais; laboratório não representa INP de campo |
| CLS lab ou campo | nenhum | NAO_EXECUTADO | loading e ações em viewport |
| LCP/INP/CLS p75 de campo | nenhum | INEXISTENTE_NA_AUDITORIA | RUM/CrUX elegível com população real |
| JavaScript/CSS bundle bytes | nenhum | NAO_EXECUTADO | `npm run build:aluno` e `build:servidores` em checkout integral |
| Repaint da Auditoria sob digitacão | nenhum | NAO_EXECUTADO | profiler com dataset fictício variado |
| Tempo de trocar entre modos | nenhum | NAO_EXECUTADO | PerformanceObserver + browser |
| Render/atualização de grade extensa | nenhum | NAO_EXECUTADO | fixture sintética e orçamento de interação |

## Recomendações verificáveis

Primeiro benchmark de build e perf em browser real, com duas variantes e modo móvel; só então testar render por módulo, atualizar parcial `data-audit`, indexar dados/filtros ou code splitting. Critério de aceitação é não regredir CWV e reduzir repaint perceptível sem introduzir complexidade desnecessária. Não afirmar ganho porcentual antecipadamente.
