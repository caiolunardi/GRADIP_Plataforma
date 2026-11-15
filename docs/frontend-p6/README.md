# P6 — Conteúdo e hierarquia das telas

**Data:** 15/11/2026. **Escopo:** apresentação e textos; nenhuma regra acadêmica, rota, dado ou contrato de componente P1/P2 foi alterado. **Sem deploy.**

## Motivação
A revisão da reformulação visual (V3 + P4) contra a norma LUX encontrou boa base técnica, mas telas que falavam do protótipo em vez de ajudar na tarefa (LUX-001, LUX-090), cabeçalho com controles demais (LUX-005) e títulos concorrentes com o H1 (DIRECAO_VISUAL, "um único h1 por tela, h2 nomeia o bloco").

## Mudanças

| Item | Antes | Depois | Critério |
|---|---|---|---|
| Painel do Aluno | Métricas "05 / Simulado / Centralizada · Componentes reutilizados" | Formulários primeiro; bloco "Como funciona um pedido" em 3 passos | LUX-001, LUX-090 |
| Formulários | Cartão "Componentes compartilhados: inputs, selects…" | Cartão "O que você vai precisar", gerado a partir dos campos obrigatórios, anexos e declarações do próprio formulário | LUX-001, LUX-092 |
| Cabeçalho | Chip, "Trocar visualização", "Aparência", "Abas", "Ajuda" e logo USP quebrando linha | Chip, Ajuda e menu **Preferências** (`<details>` nativo) com Aparência, Navegação em abas e Trocar visualização; logo USP na mesma linha | LUX-005, LUX-043 |
| Título do portal | "Painel do Aluno" no cabeçalho e no H1 | Cabeçalho mostra o portal ("Portal do Aluno"/"Portal dos Servidores"); H1 mantém o painel | LUX-041 |
| Grade, Fluxo, Auditoria | Segundo cartão com sobretítulo e faixa lateral abaixo do H1 | Título de seção simples (H2 + descrição + selo) | DIRECAO_VISUAL, LUX-101 |
| Etapas do formulário | Rolagem lateral no desktop, passo 5 cortado | Quebra de linha a partir de 791 px | LUX-060 |
| Botões de ficha | "Ficha de Ana Exemplo" visível | "Abrir ficha" visível; nome acessível "Abrir ficha de Ana Exemplo" (rótulo visível contido no nome, WCAG 2.5.3) | LUX-091 |
| Alternador de navegação | Rótulo trocava entre "Abas"/"Menu" e aria-label mudava junto | Rótulo estável "Navegação em abas"; estado só por `aria-pressed` | WAI-ARIA APG (toggle button) |
| Rodapé | "Laboratório V2.0" (README em V1.6, design em V3) | "Prévia visual", sem número de versão divergente | LUX-090 |

Menu de preferências: abre com Enter/Espaço (nativo), fecha com Escape devolvendo o foco ao botão, e fecha com clique fora. No celular o painel ocupa a largura útil abaixo do cabeçalho.

## Arquivos
- `src/pages/render.js`, `src/main.js`, `src/modules/catalog.js` (campo `portal`), `src/modules/{grade-preview,grade-workflow-preview,auditoria-preview}.js` (remoção dos sobretítulos internos).
- `src/design/v3-conteudo-p6.css` (nova folha, importada antes de `a11y-p4.css`). A consolidação da cascata fica para o PR seguinte (CFUX-036).
- Testes: `tests/frontend/content-p6.test.mjs` (5 contratos Node), `tests/p4/content-p6.spec.mjs` (4 casos Chromium `@p6`, inclusive axe do menu aberto em 320 px/claro e 1440 px/escuro); `useTheme` passou a abrir o menu de preferências; 2 asserções antigas atualizadas para o novo contrato (alternador e botão de ficha), sem afrouxar a verificação.
- `scripts/p4-report.mjs`: categoria P6 (4) e total esperado 290.

## Verificação
Ver a descrição do PR para SHA, ambiente e resultados. Comparação visual antes/depois: 19 rotas × 390/1440 px × claro/escuro, capturadas localmente (não versionadas).

## Reversão
Reverter o PR. Não há migração de dados.
