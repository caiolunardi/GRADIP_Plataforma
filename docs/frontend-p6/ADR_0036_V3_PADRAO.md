# GRADIP-UX-ADR-0036 — V3 como apresentação padrão, sem opt-in

**Data:** 15/11/2026. **Status:** proposta em PR rascunho; vale a partir do merge. **Substitui:** [GRADIP-UX-ADR-0035](../frontend-p35/ADR_V3.md) no ponto "atributo opt-in e reversão pelo atributo". **Autorização:** o responsável aceitou, na conversa de 15/11/2026, a recomendação de aposentar o opt-in e a comparação "Base anterior".

## Contexto
O ADR-0035 introduziu a V3 como camada aditiva, ativada por `data-design-system="v3"` no `.app-shell`, para revisar e reverter a mudança visual sem tocar no restante. Desde então:
- a V3 foi homologada e integrada na P4 (PR #9);
- a P6 (#14) passou a depender de classes e da hierarquia da V3, então tirar o atributo já não devolve uma tela coerente;
- a P6b (#16) tornou a cascata explícita por `@layer`, e o prefixo deixou de ser necessário para vencer folhas anteriores.

## Decisão
1. `renderShell` deixa de emitir `data-design-system`; `data-page-kind`, `data-audience` e `data-nav-mode` continuam.
2. Os seletores `.app-shell[data-design-system="v3"] …` viram `.app-shell …` (268 ocorrências em `v3-shell`, `v3-components`, `v3-pages`, `v3-conteudo-p6`, `a11y-p4`).
3. O `design-lab.html` deixa de ter o seletor "Comparar" (Design V3 × Base anterior) e mostra só o catálogo V3.
4. A **reversão** passa a ser por Git: reverter o PR correspondente. Não há mais botão de "voltar ao visual antigo".
5. Declarações das folhas antigas que nunca vencem a cascata em nenhuma tela, largura, tema ou estado medidos podem ser removidas (ver `CASCATA_CSS.md`, seção P6c).

## Consequências
- CSS mais curto e menos específico; regra nova não precisa de prefixo.
- Some a comparação lado a lado com o visual pré-V3. Se for necessária para algum registro histórico, usar capturas de uma versão anterior no Git.
- Testes que exigiam o atributo foram trocados por testes que exigem a ausência dele.

## Alternativas rejeitadas
- **Manter o opt-in indefinidamente:** custo permanente em especificidade e legibilidade para um caminho de reversão que já não funciona.
- **Remover o prefixo sem ADR:** contrariaria um registro de decisão vigente.
