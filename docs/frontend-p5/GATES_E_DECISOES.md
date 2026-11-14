# P5 — Gates de aprovação e encerramento sem extrapolar mandato

**Status:** gates editoriais propostos, não novos gates de release da Lunaris DEV. A autoridade de mudança de norma permanece no repositório `Context` e no responsável humano.

## Gates sequenciais e resultados esperados

| Gate | Critério | Estado corrente | Prova mínima |
|---|---|---|---|
| P5-G01 — proveniência | LUX ratificada, P0 diagnóstica, GRADIP P4, design system local distinguidos por SHA | DOCUMENTADO | `README` + `CONFRONTO_DE_PROVAS` |
| P5-G02 — matriz | Todos 36 CFUX mapeados com grupo, classe e limite | DOCUMENTADO (36/36) | `MATRIZ_ABC_CFUX` |
| P5-G03 — receitas | 12 RC com LUX, invariante, positivo, negativo, anti-exemplo | DOCUMENTADO (12/12) | Context `RECEITAS.md` |
| P5-G04 — normativa | C01/C02 analisadas sem editar `FRONTEND_UX_STANDARD.md` | DOCUMENTADO, NÃO RATIFICADO | Context `CANDIDATAS_NORMATIVAS.md` |
| P5-G05 — proporção | matriz componente→página→jornada/release e níveis de risco | DOCUMENTADO | Context `MATRIZ_TESTES_POR_RISCO.md` |
| P5-G06 — autocrítica | casos adversariais e limites reais | DOCUMENTADO | `ANALISE_ADVERSARIAL.md` |
| P5-G07 — integridade | comparar arquivos alterados, links, IDs, referências e escopo | **PASS NO CHECK ESTÁTICO DOCUMENTAL**; não é review independente | `VALIDACAO.md` |
| P5-G08 — revisão independente | revisor examina sobreposição LUX, segurança, exemplos e testes negativos | **PENDENTE** | Parecer de revisão com achados |
| P5-G09 — piloto de portabilidade | RC-01 e RC-07 em outro ambiente sintético, ou dispensa explicitada | **PENDENTE/DISPENSÁVEL POR DECISÃO** | Evidência e racional |
| P5-G10 — decisão humana | aprovar/adotar ou rejeitar as receitas; decidir C01, C02 e escopo | **PENDENTE** | Decisão versionada no `Context` |
| P5-G11 — integração editorial | merges dos PRs P5 separados, sem mexer automaticamente na norma | **NÃO AUTORIZADO** | Merge GitHub após G08/G10 |
| P5-G12 — alteração normativa | somente se C01/C02 ratificada em PR separado com análise de impacto | **NÃO AUTORIZADO** | Decisão humana e texto da norma |

## Propostas de decisão ao responsável

**DP-P5-A (receitas):** aceitar RC-01–RC-12 como biblioteca informativa opcional, com referências à norma existente? Recomendação **sim, após revisão editorial**, sem impor ao GRADIP legado ou a outros sistemas.

**DP-P5-B (HTTP):** aceitar C01 como **candidata forte**, condicionada ao controle efetivo de resposta HTTP e compatibilidade de segurança? Recomendação **sim como proposta**, mas **não** editar a LUX ratificada até revisão/decisão própria.

**DP-P5-C (compatibilidade):** criar C02 agora? Recomendação **não**; manter receita por ora, reabrir quando existir biblioteca de componentes distribuída independentemente com múltiplos consumidores.

**DP-P5-D (piloto):** exigir segundo produto antes de incorporar como biblioteca **informativa**? Recomendação piloto sintético de RC-01 e RC-07, com evidência; se dispensar, registrar que portabilidade é hipótese.

## O que pode ser encerrado nesta rodada

**Pode:** produção editorial da P5, análise A/B/C, propostas, autorrevisão, checks estáticos e PRs draft. **Não pode sem novo ato:** declarar norma alterada/ratificada, mudar `release.json`/G05–G07, implantar metodologia em produtos, integrar PRs, executar deploy ou tratar operações acadêmicas reais.

**Definição de pronto da P5 como entrega editorial:** 36/36 + 12/12 + C01/C02 + fontes + negativas + autocheck + dois PRs de revisão, sem mudança de runtime. **Definição de pronto para adoção oficial do método:** inclui revisão/aceite humanos, separados deste mandato.
