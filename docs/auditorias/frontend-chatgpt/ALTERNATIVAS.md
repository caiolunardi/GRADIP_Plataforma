# K — Alternativas arquiteturais fundamentadas

**Ordem correta:** primeiro foram examinadas a implementação, componentes, páginas, jornadas e lacunas. Não assumir framework preferido nem tratar preview como produto funcional.

## Três alternativas

| Critério | A — Evolução incremental Vite+JS+CSS | B — Modularização estrutural ampliada | C — Framework (React/Vue/Svelte etc.) |
|---|---|---|---|
| Problemas que resolve | contratos, foco, estado, testes e escaping com mudanças pontuais | A + separação nítida de UI state, componentes versionados e serviços | pode facilitar render declarativo/keyed diff, ecossistema de teste, composição em grande escala |
| Benefícios | menor esforço inicial, preserva legado e trabalho realizado, curva baixa | melhor equilíbrio de governança/isolamento/escala incremental; controla complexidade sem reescrita | APIs de componente robustas, padrões de estado/temas, bibliotecas prontas em casos complexos |
| Limitações | manter string templating manual/contratos ainda exige disciplina rigorosa | requer reestruturação de responsabilidades e migração progressiva; não elimina todos os riscos | mudança de stack não resolve acessibilidade automaticamente; mais toolchain e regressões |
| Migração | baixa a moderada, por componente | moderada, por famílias e rotas; event delegation pode ser preservada | alta se substituir tudo; mitigável por islands/partes |
| Regressão | menor escopo, risco concentrado em helpers globais | médio: contratos e eventos mudam; teste por rota obrigatório | maior na primeira adoção: HTML/CSS/estado/UX podem divergir do legado |
| Acessibilidade | dialog/tabs/SPA manual com APG; exige provas | contrato compartilhado pode centralizar foco, estado e erros | biblioteca acessível pode reduzir esforço, mas nenhum framework certifica WCAG |
| Manutenção | viável se poucas funcionalidades; risco com centenas de telas | boas fronteiras, API testada, centralização controlada | modularidade potencial elevada, junto a dependências atualizáveis |
| Testes | Node, DOM+Playwright+axe sem trocar stack | melhor isolamento por função/componente, contrato/fixture, TS opcional | runner/ecossistema amplos, risco de testes centrados em implementação |
| Integração futura | serviços/API separados podem ser adicionados | adaptadores claros de identidade/serviço/banco e política de erros | API integration viável, mas estados e autorização ainda exigem desenho |
| Custo operacional | menor bundle/CI inicialmente, sem novo runtime | moderado, paga-se pela manutenção de contratos | maiores dependências/tooling, não necessariamente maior hosting |
| Migração por etapas | sim: corrigir componentes compartilhados primeiro | sim: introduzir APIs/estado por família/rota e portas de regressão | sim: montar islands em containers próprios, evitando big bang |
| Vendor/libs | Vite existente, baixo lock-in de componente | JS/TS e biblioteca pequena opcionais, controlar escolhas | dependência de ecossistema e upgrades/framework API |
| Cloudflare Workers | compatível com build estático atual e asset SPA | compatível; backend permanece API/Worker separado | compatível com builds estáticos de cada alternativa; SSR não necessário para a prévia |

## Decisão provisória: B de forma seletiva, sem execução

**Preferência condicionada:** Evoluir em duas camadas: iniciar A sobre componentes comuns para bloquear erros reais (foco modal, tabs, SPA, formulário, escape, estados vazios); em seguida adotar a disciplina B de contratos/modularidade e estado por rota. Não recomendar TypeScript nem uma biblioteca por popularidade. Se o catálogo crescer para centenas de componentes, bibliotecas leves para DOM e foco podem ser justificadas por benchmark de manutenção e testes.

**Fundamentação concreta:**
1. **Não há necessidade comprovada de reconciliador virtual DOM** para 20 rotas com HTML leve e 14 eventos de auditoria, pois não medimos interação/perf.
2. **Há necessidade comprovada de contratos centrais:** GUX-001/002/003/007/014 afetam módulos múltiplos; reescrita React sem APG e gestão de foco reproduziria as falhas.
3. **Há necessidade potencial de render seletivo:** GUX-004/012. Medir sobre fixture sintética ampliada antes de trocar paradigma.
4. **Há dependência explícita do backend futuro:** separação de serviços, validação autoritativa, rascunho e identidades por perfil devem ser contratos primeiro, stack depois.

## Gatilhos para reconsiderar C

Somente se demonstrado, em benchmarking documentado, que (a) a gestão manual de estado/DOM em vários módulos causa regressões recorrentes apesar de contratos e testes; (b) atualizações de dados complexos excedem orçamento de performance/UX; (c) composição e ciclo de vida de componentes têm custo maior do que migração com isolamento de rotas; e (d) estimativa de regressão e manutenção de transição está aprovada. Uma prova de conceito pequena e reversível é preferível a reescrita geral.

## Plano de decisão sem implementação

| Gate | Prova | Resultado exigido |
|---|---|---|
| K0 | completar browser a11y/reflow, verificar 17 achados | fatos confirmados e falsificados explicitados |
| K1 | definir contratos de 4 famílias transversais | comportamento verificável, testes negativos |
| K2 | benchmark de bundle, repaint, grade extensa e input | limites medidos; não inventar score |
| K3 | comparar refatoração manual/biblioteca leve em um módulo descartável | custo de testes/integração e qualidade com prova |
| K4 | decisão humana e autorização separada | ADR versionada antes de qualquer mudança |

## Conclusão

C não demonstrou benefício líquido comprovado que soluções menores A/B não entreguem nesta baseline. Preferir B **como processo incremental**, não como reescrita, e reavaliar com browser/usuários reais sob autorização institucional.
