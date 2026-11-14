# GRADIP P5 — Maturação de receitas e norma LUX (Frontend/UX)

**Estado:** TRABALHO EDITORIAL EM BRANCH; decisões normativas em revisão. **Origem:** P0 consolidada (diagnóstico em branch não ratificada); P1–P4 implementadas e P4 integrada por PR #9. **Natureza:** governança de frontend/UX; nenhuma implementação funcional, mudança de tela, banco ou Worker.

## O que a P5 realmente entrega

- **A — Reclassificação de problemas locais:** 36 CFUX da auditoria P0 em [MATRIZ_ABC_CFUX.md](MATRIZ_ABC_CFUX.md), sem inventar que todos foram corrigidos pela P4.
- **B — Receitas de engenharia:** 12 RC com contrato, exemplo, antipadrão e teste positivo/negativo, mantidas em **proposta na biblioteca Context**, [RECEITAS.md](https://github.com/caiolunardi/Context/blob/proposal/p5-lux-receitas-20261113/lunaris-dev/v1/proposals/p5-lux-20261113/RECEITAS.md).
- **C — Lacunas da norma:** [C01 HTTP e C02 compatibilidade](https://github.com/caiolunardi/Context/blob/proposal/p5-lux-receitas-20261113/lunaris-dev/v1/proposals/p5-lux-20261113/CANDIDATAS_NORMATIVAS.md), com análise de aplicabilidade e retrocompatibilidade; **não são alterações aprovadas à norma**.
- **D — Prova e transferência:** [CONFRONTO_DE_PROVAS.md](CONFRONTO_DE_PROVAS.md), [ANALISE_ADVERSARIAL.md](ANALISE_ADVERSARIAL.md), [GATES_E_DECISOES.md](GATES_E_DECISOES.md) e [VALIDACAO.md](VALIDACAO.md). Exemplos adaptáveis na [biblioteca proposta](https://github.com/caiolunardi/Context/blob/proposal/p5-lux-receitas-20261113/lunaris-dev/v1/proposals/p5-lux-20261113/EXEMPLOS_DE_PROVAS.md).

## Baseline e fronteiras

| Natureza | Repositório | Estado |
|---|---|---|
| Produto P4 | `GRADIP_Plataforma/main@c337c65` (integração PR #9 em `32edc2e`) | Fechada, 86 Node/286 browser/3 builds atestados; **P4 não publicada por esse merge** |
| Norma LUX | `Context/lunaris-dev/v1/FRONTEND_UX_STANDARD.md@1bf1b6b` | **RATIFICADA DEC-003**, permanece intacta |
| Proposta P5 central | `Context@f47a6c372808fb2e41d14458f6cb364b7a699a9e`, branch `proposal/p5-lux-receitas-20261113` | Rascunho; sem merge, sem ratificação |
| Produto P5 | branch `feat/p5-maturacao-lux-20261113`, baseada em `main@c337c65` | Documentos de análise, sem alteração do runtime |
| Design system IPUSP | `Sistemas_IPUSP_GoogleScript/docs/UX_DESIGN_SYSTEM.md` e `UX_COMPONENT_RECIPES.md` | Fonte específica do produto, não substituída pelas receitas LUX |

**Atenção:** documento de P0 ainda é proposta diagnóstica, não norma. As provas reais da P4 são relativas ao código `d5465e3`; aprovações manuais foram **agrupadas** pelo responsável e não comprovam execução individual de NVDA/VoiceOver ou conformidade WCAG integral.

## Decisões recomendadas

1. **Aprovar RC-01–RC-12 apenas como receitas informativas da biblioteca**, após revisão editorial/casos negativos e piloto proporcional.
2. **C01:** sugerir evolução LUX condicional para respostas HTTP, somente depois de examinar compatibilidade e autorização humana.
3. **C02:** não ratificar agora; registrar como receita de compatibilidade, reabrir quando houver consumidores independentes reais.
4. **Conferir critérios por risco**, em vez de aplicar cegamente a matriz de 266 cenários do GRADIP a todo sistema.
5. **Não alterar** o produto ou o design system para “adotar a metodologia”. Cada futuro projeto decide sua versão, risco, exceções e gates em seu próprio contexto.

## Estado de conclusão

A produção destes documentos **não equivale** a auditoria independente, piloto interproduto, ratificação C01/C02, merge da P5 ou deploy. PRs de GRADIP e Context devem ficar em **draft** até revisão e aceite humano.
