# P6b — Cascata CSS explícita por camadas (CFUX-036)

**Data:** 15/11/2026. **Escopo:** organização do CSS, **sem mudança visual**. Empilhado sobre a P6 (conteúdo e hierarquia). **Sem deploy.**

## Problema
A ordem de importação em `src/main.js` (15 folhas por fase: legado, P2, P3, V3, P4) era o único contrato da cascata. Correções novas venciam por especificidade (`.app-shell[data-design-system="v3"] …`) ou por `!important` (37 ocorrências), e as mesmas regras de estado estavam repetidas em até três arquivos.

## Decisão
1. **`src/design/layers.css`** declara a ordem, importado antes de qualquer folha (também no `design-lab.html`):
   `@layer tema, base, modulos, componentes, paginas, v3, ajustes, estados;`
2. **Cada folha inteira dentro da sua camada.** Camada posterior vence a anterior **independentemente da especificidade**. Dentro da mesma camada vale a regra de sempre (especificidade e ordem).
3. **`src/design/estados.css`** (última camada) concentra o que antes estava duplicado: `[hidden]`, troca de logos por tema, borda de campo inválido e a tela de escolha sem menu.
4. **`!important`** caiu de 37 para 16 ocorrências, todas nos usos previstos: `.visually-hidden` (9, padrão de texto só para leitor de tela), `[hidden]` (1), movimento reduzido (4 no tema + 2 na Grade). O teste `cascata-css.test.mjs` trava esse número.

| Camada | Folhas |
|---|---|
| tema | legacy-theme.css |
| base | styles.css (absorveu legacy-look.css na P6c) |
| modulos | grade-preview, grade-workflow-preview, auditoria-preview, sidebar-categorias |
| componentes | components-p2.css |
| paginas | pages-p3.css |
| v3 | v3-tokens, v3-shell, v3-components, v3-pages |
| ajustes | v3-conteudo-p6.css, a11y-p4.css |
| estados | estados.css |

## Conflitos encontrados e corrigidos
Com camadas, duas regras que só venciam por especificidade passaram a perder. Ambas foram encontradas pela comparação e mudadas de lugar, sem alterar valores:
- Itens do submenu dos servidores (`.nav-section-items .nav-item`, 12 px, 40 px de altura) perdiam para `.nav-item` da V3 → movida para `v3-shell.css`.
- A última linha da tabela da Auditoria ganhava borda inferior (+1 px) → `.aud-table tr:last-child td{border-bottom:0}` em `auditoria-preview.css`.
- A borda de campo inválido dependia de `!important` → movida para `estados.css`.

## O que ficou de fora, de propósito (resolvido na P6c, abaixo)
- **Prefixo `.app-shell[data-design-system="v3"]`:** mantido na P6b. O `design-lab.html` usa o atributo para comparar "Base anterior" × V3, e o ADR-0035 define o atributo como mecanismo de reversão. Com as camadas o prefixo deixa de ser necessário para vencer a cascata; removê-lo, e fundir as folhas legado + V3 por componente, é decisão do responsável (aposentar a "Base anterior").
- **Fusão física das folhas por papel:** não feita nesta rodada para manter o diff revisável e a comparação pixel a pixel conclusiva.

## Verificação
Feita contra a build da P6 (mesmo conteúdo, cascata antiga):
- 336 capturas (19 rotas × 7 larguras × 2 temas + menu aberto, ajuda, ficha, modo abas, erros de validação) comparadas pixel a pixel com três execuções de referência. Restam só diferenças de 2 a 16 px em faixas de 2–4 px na borda de áreas roláveis, as mesmas que variam entre as próprias referências.
- Estilos computados de **todas as propriedades de todos os elementos** (inclusive `::before`/`::after`) em 134 casos (19 rotas × 360/768/1440 × claro/escuro + estados). Resultado na descrição do PR.
- Node, três builds e a bateria Playwright/axe: ver descrição do PR.

## Como seguir daqui
- Regra nova vai para a camada do seu papel; não precisa de prefixo nem `!important` para vencer folhas de camadas anteriores.
- Se uma regra de camada anterior "parar de funcionar", ela estava vencendo por especificidade: mova-a para a camada certa em vez de aumentar a especificidade.

## P6c — V3 sem opt-in e poda das declarações mortas (15/11/2026)
Decisão em [ADR-0036](ADR_0036_V3_PADRAO.md).

1. **Prefixo removido.** `.app-shell[data-design-system="v3"]` virou `.app-shell` (268 seletores). A mudança é uniforme dentro de cada camada, então a precedência entre regras da mesma camada não muda. Prova: estilos computados idênticos em 134 casos.
2. **Poda medida pelo próprio Chrome.** Um script via DevTools Protocol (`CSS.getMatchedStylesForNode`) percorreu as 19 rotas em 7 larguras × 2 temas, mais estados (menu Preferências, ajuda, erros de validação, linha de disciplina adicionada, ficha, filtro sem resultado, detalhe da Grade, Agenda, Mapa de calor, abas dos gerenciadores, Diplomas e Estrutura, modo abas e tela de escolha). Para cada elemento e pseudo-elemento ele aplicou a ordem da cascata (camada, especificidade, ordem e `!important`) e marcou quais declarações venceram ao menos uma vez. As **467 declarações** que casaram com algum elemento mas nunca venceram foram removidas, junto com as regras que ficaram vazias. Regras que nunca casaram (como `:hover`, `:focus` e movimento reduzido) **não** foram tocadas. `legacy-theme.css`, `estados.css` e `a11y-p4.css` ficaram fora da poda.
3. **`legacy-look.css` incorporado ao `styles.css`.** As duas estavam na mesma camada (`base`) e em sequência, então concatenar não muda a cascata.
4. **Laboratório** (`design-lab.html`): sem o seletor "Comparar"; passa a carregar também `v3-conteudo-p6.css` e `a11y-p4.css`, como o app. Ganhou um estilo local `.lab-theme` para o seletor de aparência que fica no próprio cabeçalho.

Resultado: o CSS caiu de 115 KB para 95,5 KB (−17%) e de 17 para 16 folhas. As maiores reduções foram em `styles.css`+`legacy-look.css` (24,7 → 15,8 KB), `v3-pages.css` (−31%) e `sidebar-categorias.css` (−23%).

**Limite da poda:** ela vale para as telas e estados medidos. Uma tela nova pode usar uma regra antiga que foi podada; nesse caso a regra precisa ser escrita de novo, na camada certa.
