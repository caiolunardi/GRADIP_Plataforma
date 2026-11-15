# GRADIP-UX-ADR-0035 — Camada visual V3 local e reversível

> **Substituído em parte** pelo [ADR-0036](../frontend-p6/ADR_0036_V3_PADRAO.md) (15/11/2026): a V3 passa a ser a apresentação padrão, sem o atributo opt-in, e a reversão é por Git.

**Data:** 13/11/2026. **Status:** implementada em branch para avaliação, sem aceite de merge/deploy. **Fonte da autorização:** responsável pediu uma P3.5 caprichada após testar a P3 em localhost.

## Problema
P1 contratou os comportamentos, P2 integrou os componentes, P3 corrigiu as páginas; porém o CSS mantém estilo de origens diferentes. Uma reforma monolítica poderia alterar lógica ou invalidar o mapa temporal de aulas. A norma LUX exige consistência, mas não prescreve stack ou marca.

## Decisão
Camada visual incremental sobre a P3, com quatro folhas específicas e atributo opt-in:

- `v3-tokens.css`: aliases derivados de tokens institucionais `--gradip-*`.
- `v3-shell.css`: orientação, navegação e responsividade.
- `v3-components.css`: apresentação sem tocar eventos/atributos dos componentes P1/P2.
- `v3-pages.css`: arquétipo via `data-page-kind`, mapeado de `m.type` do catálogo local.
- `renderShell` define `data-design-system="v3"`; `src/main.js` importa as folhas ao final da cascata.
- `design-lab.html` permite inspeção local isolada, sem endpoint/conta/registro.

## Alternativas rejeitadas
1. **Reescrever todos os CSS antigos numa única rodada:** risco desproporcional sem base de screenshots; deferido.
2. **Importar UI framework ou outra stack:** custo, divergência de tokens e bundle sem ganho justificado.
3. **Duplicar os estilos de cada gerenciador:** fragmenta manutenção e viola LUX-012/021.
4. **DOM separado para dark:** desnecessário, contraria contrato de tema.
5. **Modernização por glow/3D:** estética não funcional, especialmente em sistemas administrativos.
6. **Alterar norma Context/LUX junto do produto:** fora do mandato P3.5.

## Benefícios e riscos
**Benefícios:** regressão funcional reduzida, revisão por arquivo/camada, implementação visual efetiva em todas as páginas, continuidade institucional, facilidade de rollback, identidade estável.

**Riscos:** outras folhas ainda podem competir por especificidade; V3 **não** fecha o débito CFUX-036 de limpeza integral da cascata. Sem browser real, não há garantia de reflow, contraste computado ou satisfação do usuário. Benchmarks de bundle/renderização (CFUX-017/033) permanecem pendentes.

## Sequência de integração
P3 (PR #7) deve ser aprovada/mergeada primeiro. Só depois revisar/retargetear o PR V3 contra a main atual; não publicar V3 direto da branch empilhada. Verificar Node/3 builds, comparar ambos portais e laboratório, teclado/axe/zoom e obter aceite humano específico.

## Reversão
Antes do merge: não integrar. Após merge: PR de revert da mudança visual completa, removendo as quatro importações e os atributos opt-in do shell. Não exige migração de banco, retorno da Grade nem reversão de regra acadêmica.
