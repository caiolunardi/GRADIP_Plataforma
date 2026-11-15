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
| base | styles.css, legacy-look.css |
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

## O que ficou de fora, de propósito
- **Prefixo `.app-shell[data-design-system="v3"]`:** mantido. O `design-lab.html` usa o atributo para comparar "Base anterior" × V3, e o ADR-0035 define o atributo como mecanismo de reversão. Com as camadas o prefixo deixa de ser necessário para vencer a cascata; removê-lo, e fundir as folhas legado + V3 por componente, é decisão do responsável (aposentar a "Base anterior").
- **Fusão física das folhas por papel:** não feita nesta rodada para manter o diff revisável e a comparação pixel a pixel conclusiva.

## Verificação
Feita contra a build da P6 (mesmo conteúdo, cascata antiga):
- 336 capturas (19 rotas × 7 larguras × 2 temas + menu aberto, ajuda, ficha, modo abas, erros de validação) comparadas pixel a pixel com três execuções de referência. Restam só diferenças de 2 a 16 px em faixas de 2–4 px na borda de áreas roláveis, as mesmas que variam entre as próprias referências.
- Estilos computados de **todas as propriedades de todos os elementos** (inclusive `::before`/`::after`) em 134 casos (19 rotas × 360/768/1440 × claro/escuro + estados). Resultado na descrição do PR.
- Node, três builds e a bateria Playwright/axe: ver descrição do PR.

## Como seguir daqui
- Regra nova vai para a camada do seu papel; não precisa de prefixo nem `!important` para vencer folhas de camadas anteriores.
- Se uma regra de camada anterior "parar de funcionar", ela estava vencendo por especificidade: mova-a para a camada certa em vez de aumentar a especificidade.
