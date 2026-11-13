# K — Alternativas de arquitetura

Comparação feita **depois** da auditoria e baseada apenas nos achados com evidência (ACHADOS.md). Preferência tecnológica não é critério (LUX-013). Nenhuma alternativa foi implementada ou prototipada — os custos são estimativas qualitativas, não medições.

## Alternativas

- **A — Manter a arquitetura e corrigir localmente.** Cada achado corrigido no lugar onde aparece (ex.: restaurar foco em cada handler, escapar cada interpolação).
- **B — Evolução incremental com camada de contratos.** Manter Vite + JavaScript + HTML por string, e introduzir: (1) `html` com escape por padrão e um único `esc`; (2) etapa pós-render/pós-rota (foco, título, anúncio); (3) primitivas compartilhadas Dialog, Tabs/ToggleGroup, Toast/LiveRegion, TableScroll, Field, FilterableList, com contrato documentado (LUX-020); (4) harness de testes (os scripts desta auditoria como semente) em CI; (5) opcionalmente verificação de tipos por JSDoc (`// @ts-check`) sem migrar para TypeScript.
- **C — Migrar para um framework de componentes** (React, Preact, Svelte, Lit ou similar), reescrevendo shell, páginas e módulos.

## Critérios e avaliação

| # | Critério | A | B | C |
|---|---|---|---|---|
| 1 | Resolve a causa dos achados estruturais (GUX-001/002/003/004/012/013/014/020/022) | ❌ trata sintomas; repetirá em cada tela nova | ✅ corrige na causa (contratos únicos) | ⚠️ resolve escape e reconciliação; foco, título, diálogo e ARIA continuam exigindo trabalho explícito |
| 2 | Evidência de que o problema é da tecnologia | — | ✅ os defeitos são de contrato/comportamento, não do Vite/JS | ❌ nenhum achado é causado pela ausência de framework |
| 3 | Custo/esforço | baixo por item, alto acumulado | médio, concentrado na onda 1 | alto (reescrita de 27 componentes e 20 rotas) |
| 4 | Risco de regressão | médio (muitas mudanças dispersas) | baixo-médio (migração por primitiva, com testes) | alto (troca total) |
| 5 | Reversibilidade (LUX-014) | alta | alta (cada primitiva é um PR reversível) | baixa |
| 6 | Preservação do design system e tokens | ✅ | ✅ | ⚠️ exige reimplementar tokens/tema no novo modelo |
| 7 | Dependências novas | nenhuma | nenhuma obrigatória | framework + ecossistema |
| 8 | Desempenho (I) | ✅ já dentro da meta | ✅ igual | ⚠️ bundle maior; sem ganho mensurável necessário |
| 9 | Segurança por padrão (GUX-013) | ❌ depende de disciplina | ✅ escape por padrão + teste de contrato | ✅ escape por padrão nativo |
| 10 | Testabilidade | ⚠️ | ✅ primitivas testáveis isoladamente | ✅ |
| 11 | Preparação para o backend (estados de carregamento, erro, autorização) | ❌ | ✅ Field/Toast/Dialog já modelam erro e processamento | ✅ |
| 12 | Aderência à norma (LUX-011/013/014/020/023/071/100) | ❌ não cria contratos | ✅ | ⚠️ reescrita sem medição contraria LUX-071 ("medir antes de reescrever") |

## Recomendação

**Alternativa B.** Os 40 achados apontam para a falta de contratos e de uma etapa pós-render — não para limitações do Vite ou do JavaScript sem framework. O desempenho medido está folgado, o design system é seguido nos tokens e o código é pequeno (1.250 linhas de JavaScript e cerca de 950 de CSS em `src/`, contadas com `wc -l`; `auditoria-preview.css` é uma linha minificada), o que torna barato introduzir primitivas e migrar tela a tela. A troca de framework (C) só corrigiria de graça o escape de HTML; foco, títulos, diálogo, abas APG, validação acessível e estados vazios continuariam exigindo o mesmo trabalho, com custo e risco muito maiores e sem evidência que a justifique. A (correções locais) é a pior opção a médio prazo, porque cada nova tela reproduziria os defeitos.

**Condições para reavaliar C:** se, depois da onda 1, (a) a medição de campo mostrar INP p75 > 200 ms por causa do re-render integral, ou (b) a complexidade de estado com o backend (formulários longos, sincronização) tornar a abordagem de string inviável segundo métricas de defeitos. Até lá, C é **não recomendada**.

**O que espera o backend:** autorização no servidor (GUX-018), idempotência (LUX-055), rascunhos persistentes (GUX-006), confirmação de decisões reais (GUX-040), estados de carregamento (LUX-072). Devem ser requisitos das primitivas da onda 1, não correções agora.
