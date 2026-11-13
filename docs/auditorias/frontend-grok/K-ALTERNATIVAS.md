# K — Alternativas de arquitetura

A comparação foi feita **depois** da auditoria e usa só achados com evidência (ACHADOS.md, 44 GUX). Preferência tecnológica não é critério (LUX-013). Nenhuma alternativa foi implementada ou prototipada nesta rodada, então custos e riscos são **estimativas qualitativas fundamentadas**, não medições. Os caminhos e os 12 critérios seguem literalmente a seção 13 do mandato.

## Os três caminhos

- **A — Evolução incremental atual.** Manter Vite, JavaScript e CSS, reorganizando componentes, contratos, estado, testes e CSS. Concretamente:
  1. função `html` com escape por padrão e um único `esc`;
  2. etapa pós-render/pós-rota que trata foco, título e anúncio;
  3. primitivas Dialog, Tabs/ToggleGroup, Toast/LiveRegion, TableScroll, Field e FilterableList, com contrato LUX-020;
  4. limite de erro no render;
  5. CSS em `@layer`, sem sobrescrita entre arquivos e com cores só por tokens;
  6. os scripts desta auditoria como semente de testes em CI;
  7. lockfile.
- **B — Modularização estrutural ampliada.** Tudo de A, mais:
  1. redistribuir responsabilidades (separar `main.js` em roteador, store e controladores por módulo; extrair as páginas de `render.js`);
  2. APIs formais de componente;
  3. adoção gradual de TypeScript (JSDoc `@ts-check` → `.ts`);
  4. eventual biblioteca leve de templates/reatividade (ex.: lit-html, uhtml, Preact signals) — sem reescrever o portal.
- **C — Migração para framework de componentes** (React, Vue, Svelte ou equivalente), reescrevendo shell, páginas e módulos. Seria superior se o produto precisasse de reconciliação de DOM e estado reativo complexo, que é o que essas ferramentas resolvem. A pergunta é se os achados exigem isso.

## Avaliação pelos 12 critérios da seção 13

| Critério | A — Evolução incremental | B — Modularização ampliada | C — Framework de componentes |
|---|---|---|---|
| **Benefícios** | Ataca as causas confirmadas: contratos (GUX-014/020), escape por padrão (GUX-013), foco/título (GUX-001/003), primitivas (GUX-002/004/008/012/022), erro de render (GUX-041), CSS (GUX-044). Zero dependências novas. | Os de A, mais tipagem (pegaria erros como o `TypeError` de GUX-021/041 em tempo de build), fronteiras de módulo mais claras para crescer para "muitos aplicativos" e reatividade localizada se surgir estado complexo. | Escape automático, reconciliação (preserva foco e estado de campos entre renderizações) e ecossistema de componentes acessíveis prontos. |
| **Limitações** | A disciplina de usar só as primitivas depende de revisão e lint. Concatenação de strings continua (mitigada por `html`). Sem tipagem estática. | Custo de aprendizagem e de configuração maior que A. Uma biblioteca leve adiciona dependência sem achado que a exija hoje. | Foco após navegação, título, diálogo APG, abas APG, validação acessível, estados vazios e contraste **continuam exigindo trabalho explícito**: frameworks não resolvem GUX-002/003/004/005/009/011/012/022 sozinhos. |
| **Complexidade de migração** | Baixa a média. 1.250 linhas de JS, 18 arquivos em `src/`; uma primitiva por vez. | Média. Reorganização de `main.js`/`render.js` e conversão gradual de tipos. | Alta. Reescrever 27 componentes e 20 rotas, tema, ícones e os três módulos especializados. |
| **Risco de regressão** | Baixo a médio. PRs pequenos com testes de contrato e axe/teclado por primitiva. | Médio. Mudanças estruturais maiores, mitigáveis por etapas. | Alto. Troca total, regressões visuais e de comportamento em todas as telas ao mesmo tempo. |
| **Efeito sobre acessibilidade** | Direto: as primitivas carregam o comportamento APG uma vez para todas as telas. As 16 perdas de foco das jornadas têm uma causa só. | O mesmo de A; tipos ajudam a exigir `label`/`name` por contrato. | Indireto: o framework não garante acessibilidade; bibliotecas prontas podem ajudar, mas também trazem padrões próprios que exigem auditoria. |
| **Efeito sobre manutenção** | Melhora: uma implementação por padrão (hoje: escape ×4, botão ×2, abas ×4) e CSS sem sobrescrita. | Melhora mais em escala (muitos aplicativos), ao custo de mais estrutura. | Boa a longo prazo se a equipe dominar o framework; ciclo de atualização do fornecedor passa a ser custo permanente. |
| **Capacidade de testes** | Boa: funções puras já são testáveis em Node (05 importou os módulos reais); Playwright/axe já funcionam (01–11). | Melhor: tipos + módulos menores + testes de unidade por controlador. | Boa (testing-library etc.), mas a suíte começa do zero e os scripts desta auditoria precisariam de adaptação. |
| **Impacto sobre integrações futuras** | Primitivas Field/Toast/Dialog já modelam carregamento, erro e confirmação para o backend (LUX-054/055/072). `html` com escape é pré-requisito para receber dados de API. | Igual a A, com contratos tipados para os payloads da API. | Igual em capacidade; integração com API é `fetch` em qualquer caminho. |
| **Custo operacional** | Nenhum novo: mesmo build, mesmo deploy estático. | Etapa de verificação de tipos no CI; atualização da biblioteca leve, se adotada. | Atualizações do framework e do ecossistema; bundle maior (não medido nesta rodada). |
| **Possibilidade de migração por etapas** | Total: primitiva a primitiva, tela a tela. | Alta: `@ts-check` por arquivo; biblioteca só nos módulos que precisarem. | Limitada: ilhas de framework dentro do shell atual são possíveis, mas duplicam o modelo de render durante a transição. |
| **Dependência de fornecedores ou bibliotecas** | Nenhuma além de Vite (dev). | TypeScript (dev) e, opcionalmente, uma biblioteca pequena. | Framework e bibliotecas de componentes: dependência permanente. |
| **Compatibilidade com Cloudflare Workers e com o backend futuro** | Total: continua gerando assets estáticos servidos pelo Worker com fallback SPA (wrangler atual). | Total, pelo mesmo motivo. | Compatível como SPA estática. SSR exigiria adaptador para Workers e mudaria a configuração de deploy, que está fora deste mandato. |

## Recomendação

**Caminho A agora, com dois elementos de B adotados por gatilho, e C não recomendado.**

1. **Por que A resolve:** os 44 achados apontam para falta de contratos, de primitivas compartilhadas, de etapa pós-render e de escape por padrão. Nenhum depende de uma capacidade que só um framework oferece.
   - O desempenho está folgado: LCP 1,1–1,2 s em laboratório e evento máximo de 64 ms com CPU 4×.
   - Os listeners não vazam.
   - Os tokens já seguem o design system.
2. **Por que uma solução menor seria insuficiente:** correções pontuais sem contrato (consertar cada handler e cada interpolação) já foram tentadas no próprio código, e a evidência mostra que não se generalizam:
   - a restauração de foco existe só no mapa de calor e na busca da Auditoria, e as outras 16 ocorrências das jornadas continuam;
   - o padrão correto de região rolável (`.gp-quadro-scroll`) existe e não foi reutilizado em quatro tabelas;
   - há quatro cópias corretas de `esc` e, ainda assim, 13 interpolações sem escape.

   Por isso A precisa incluir contratos, primitivas e testes. Só "corrigir os bugs" não basta.
3. **Elementos de B, por gatilho:**
   - (a) `// @ts-check` com JSDoc nos contratos das primitivas logo no início, com custo baixo e efeito direto em GUX-021/041;
   - (b) reorganizar `main.js`/`render.js` e avaliar biblioteca leve de templates **apenas** se, após a onda 1, a quantidade de aplicativos ou a complexidade de estado com o backend exceder o que as primitivas sustentam, medido por taxa de defeitos de render/estado ou por INP de campo p75 > 200 ms.
4. **Por que não C:** C só corrigiria "de graça" o escape (GUX-013, que A resolve com `html`) e a preservação de foco por reconciliação (GUX-001, que A resolve com a etapa pós-render). Teria o maior custo, risco e dependência, sem medição que justifique reescrita (LUX-071). **Condição para reavaliar C:** o mesmo gatilho do item 3b persistir **depois** de B.

**O que espera o backend (requisitos, não defeitos):** autorização no servidor (GUX-018), idempotência (LUX-055), rascunhos persistentes (GUX-006), confirmação de decisões reais (GUX-040), estados de carregamento (LUX-072), eventos reais na Central de Auditoria (B §3 item 15). Devem entrar como requisitos das primitivas da onda 1.
