# H — Acessibilidade e responsividade: código x navegador

**Critérios:** LUX-030 a LUX-036; LUX-060 a LUX-063; WCAG 2.2 AA e WAI-ARIA APG como referências. A investigação de *código* não certifica conformidade. Não foi possível abrir os Workers no browser da sessão nem ter checkout completo no container, portanto **nenhum viewport, zoom, leitor de tela, axe ou Lighthouse foi executado**.

## Matriz exigida de viewport

| Largura CSS | Modo claro | Modo escuro | Zoom 200% | Zoom 400% | Transbordamento | Evidência |
|---|---|---|---|---|---|---|
| 320 | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_VERIFICAVEL | sem browser/site |
| 360 | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_VERIFICAVEL | sem browser/site |
| 390 | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_VERIFICAVEL | sem browser/site |
| 480 | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_VERIFICAVEL | sem browser/site |
| 768 | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_VERIFICAVEL | sem browser/site |
| 1024 | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_VERIFICAVEL | sem browser/site |
| 1440 | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_EXECUTADO | NAO_VERIFICAVEL | sem browser/site |

## Verificações de código com resultados reproduzíveis

| Requisito | Evidência de implementação | Limite e estado |
|---|---|---|
| Landmarks | `render.js:43,53-58` usa nav, main, footer e `tabindex=-1` | existe suporte para foco programático, mas navigate não chama `focus` — GUX-003 |
| Foco visível | `src/styles.css:12` define `:focus-visible` com 3px; CSS especializado também | contraste calculado e clipping não verificados |
| Skip link | `render.js:41` e `main.js:174` | botão move foco ao main; keyboard/browser não ensaiado |
| Sidebar | `<details>/<summary>` e links `aria-current` | padrão nativo é positivo; verificar teclado/semântica real |
| Tabs | `render.js:18` usa `role=tab` e `aria-selected` | falta `aria-controls`, painel, roving/tab arrows — GUX-002 |
| Modal | `role=dialog`, `aria-modal=true`, foco primeiro fechamento e Esc | ausência de trap e inert verificada no controlador — GUX-001 |
| Campos | labels presentes nos `input/select/textarea` | marcador * sem required/aria-required e erros por campo — GUX-005 |
| Descrição de resultados | `aria-pressed` no mapa de calor, caption+th da tabela e contagens | grade completa e leitor de tela sem prova |
| Reflow horizontal | wrappers `overflow-x:auto` em Grade/tabelas e breakpoints 530/700/790 etc. | implementar estratégia explícita é positivo, mas reflow real não medido |
| Redução de movimento | `@media(prefers-reduced-motion:reduce)` existe em styles/grade/workflow/sidebar | chamada JS `scrollIntoView({behavior:"smooth"})` ignora preferência — GUX-017 |
| Estado por cor | chips exibem texto, heatmap exibe contagens | contraste e distinção não textuais requerem browser |
| Temas | tokens semanticamente parametrizados, `prefers-color-scheme`, preferência armazenada | contraste dos elementos reais AA não medido |
| Alvos | sidebar `min-height:43px`, modal close 43px, grade min 40px em CSS | cumprir 24x24 ou exceções depende retângulo final + espaçamento, não declarado só por CSS |
| Textos longos | alguns wrappers `overflow-wrap:anywhere`; no CSS global tabelas min-width570px | truncamentos, orientação landscape e ordem visual pendentes |

## Roteiro obrigatório de validação futura (não executado)

1. Para cada uma das sete larguras, executar em Chromium/Firefox/Safari quando possível ambos os temas e modo sistema; verificar reflow, visibilidade de todos os botões, cabeçalhos, tabelas, scroll interno e rolagem da página.
2. Tab, Shift+Tab, Enter, Space, Escape; no tabbar ArrowLeft/ArrowRight/Home/End; nos modais avaliar Tab circular, retorno de foco e impossibilidade de interagir com o fundo.
3. Zoom 200% e 400% e viewport equivalente conforme WCAG 1.4.10, 1.4.4; não tratar rolagem horizontal de tabela informacional como falha automática.
4. Emular `prefers-reduced-motion: reduce`; verificar CSS e o scroll programático de etapas.
5. Axe-core automático + revisão manual de WCAG 2.2 AA; medir contraste dos pares reais de texto/fundo/foco em ambos temas, com capturas e versão do navegador.
6. NVDA/Firefox ou VoiceOver/Safari em tabbar, modal, formulário, tabela, heatmap e navegação SPA; registrar fala/ordem e não somente existência de ARIA.

**Conclusão:** há boas práticas pontuais no código, mas nenhuma declaração global de WCAG 2.2 AA é justificada. A severidade dos problemas de foco e abas é alta pela natureza de interação de uma instituição pública, apesar da ausência de prova em tecnologia assistiva.
