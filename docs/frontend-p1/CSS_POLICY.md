# Limites de CSS, tokens e identidade GRADIP na P1

> **Atualização 15/11/2026 (P6b):** a ordem da cascata agora é explícita por `@layer` (`src/design/layers.css`). Ver [`docs/frontend-p6/CASCATA_CSS.md`](../frontend-p6/CASCATA_CSS.md). A lista de importação abaixo é histórica.

O design system específico do produto é `Sistemas_IPUSP_GoogleScript/docs/UX_DESIGN_SYSTEM.md`; a norma LUX universal exige qualidade, não define a identidade estética da USP/IPUSP. A P1 **não alterou nenhuma folha CSS**. Reorganizar cascata sem baseline de screenshots introduziria risco desproporcional em 2 portais.

## Ordem atual de importação, mantida

1. `legacy-theme.css` — tokens de tema institucional;
2. `styles.css` — estrutura/layout genérico;
3. `legacy-look.css` — apresentação do legado, inclusive sobrescritas;
4. `grade-preview.css` — prefixo `gp-`;
5. `grade-workflow-preview.css` — prefixo `wf-`;
6. `auditoria-preview.css` — prefixo `aud-`;
7. `sidebar-categorias.css` — navegação por categorias.

O Grok contabilizou 42 seletores redefinidos entre arquivos, 22 usos `!important` e cores literais; não se deduz que todos sejam bugs. **Contrato de construção para P2:** nova classe específica tem responsabilidade declarada, não deve depender de sobrescrever 3 folhas anteriores, usa token semântico quando existir, e precisa de contraste verificado claro/escuro e movimento reduzido. `@layer`, Stylelint e migração de cores são opções a validar com regressão visual, não imposição retroativa desta P1.

## Gates para qualquer futura mudança CSS

- Capturas a 320, 360, 390, 480, 768, 1024, 1440 px com temas claro/escuro; zoom 200/400 e textos grandes.
- Componentes críticos: modal, barras e abas, tabela com overflow, Grade Semana/Agenda/Heatmap, fluxo docente, auditoria.
- Verificação de contraste por par de cores computadas; não inferir violação a partir de um ponto decorativo redundante.
- Preservar paleta e logotipos; registrar exceção visual para glow/gradientes quando houver decisão humana.
- Nenhuma mudança de CSS na P1 significa que achados de contraste GUX-009 foram resolvidos: **continuam na P2**.
