# M — Revisão crítica da norma LUX sem ratificação

Fonte: `Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`, `FRONTEND_UX_STANDARD.md` / DEC-003. Este documento **não altera**, **não revoga** e **não aprova** qualquer requisito LUX. Separar três espécies de constatação:

## A — Não conformidades do GRADIP ante requisitos já existentes

| Casos | Norma vigente | Evidência | Juízo |
|---|---|---|---|
| GUX-001/002/003 | LUX-031/032/042 | fonte modal, tabs e navegação sem comportamento completo | não criar nova norma para exigir foco/ARIA corretos |
| GUX-005/014 | LUX-050/051 | campos com required ornamental e erro só toast | contrato já exige orientação/correção |
| GUX-008/009/010/016 | LUX-004/093 | falsos vazios e fallback de pessoa | diferenciar vazio/filtro/erro já previsto |
| GUX-011 | LUX-080 | sink de ID artificial sem escape na string HTML | escopo da norma já compreende texto externo não executável |
| GUX-007/012 | LUX-011/020/071 | falta de API/testes, repintura total | priorizar implementação/medição, não inventar obrigação |

## B — Lacunas nas regras de construção (objetivos já previstos na norma)

| Proposta de receita | Motivação e evidência | Alcance, impacto e texto sugerido (não aprovado) | Referência |
|---|---|---|---|
| LUX-RC-01 Contrato de diálogo | GUX-001, toda modal do shell | **Contrato de componente Dialog**: API `open(closeReason),initialFocus,returnFocus,role,ariaLabel`; Tab/Shift+Tab circular; plano de inert/scroll e fechamento; testes em pelo menos 2 contextos. Sem duplicar script por página. | WAI-ARIA APG dialog: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ |
| LUX-RC-02 Tabs | GUX-002 em 4 páginas | **Receita de tabs**: IDs estáveis; tablist/tab/tabpanel; roving tabindex e setas/Home/End; estado `aria-selected` consistente; foco após mudança. Alternativa com botões comuns sem role tab válida quando apropriado. | https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ |
| LUX-RC-03 Navegação SPA | GUX-003/004, duas audiências | **Contrato RouteLifecycle**: atualiza título/heading, foco principal, contexto de retorno, anúncio ao leitor, estado de filtros, posição de rolagem e cancelamento de render. Deve cobrir mudança por hash e browser history. | WCAG 2.2: https://www.w3.org/TR/WCAG22/; WAI APG |
| LUX-RC-04 Form field/errors | GUX-005/006/014 | **Contrato Field**: `name,label,required,value,hint,error,aria-describedby,dirty`, validação por cliente demonstrativa/autoridade server, sem perda silenciosa e sem toast como único erro. | WCAG 3.3 e LUX-050..055 |
| LUX-RC-05 Escaping | GUX-011 e helpers markup | **Receita de interpolação**: dados de domínio só por textContent ou escape contextual por texto/atributo/URL; proibir `rawExtra` de fonte externa; teste de payload sintético com tag e aspas. Não declarar innerHTML proibido universalmente. | OWASP XSS Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet/ |
| LUX-RC-06 Estado vazio | GUX-008/009/010/016 | **Componente EmptyState** distingue `zero_records`, `no_filter_matches`, `load_error`, `unauthorized`, `not_found`, com ação de recuperação e anúncio. | LUX-093; Nielsen heurística visibilidade de status |
| LUX-RC-07 Chart/grade | C-24/C-29/C-30 e browser pendente | **Receita de dados densos**: cabeçalhos, caption, zoom 400%, rolagem confinada e resumo textual equivalente, sem confiar só em title/cor. | LUX-031/033/063; WCAG 1.4.10 |
| LUX-RC-08 Orçamento de re-render | GUX-012/013, sem perf medida | **Receita Performance**: documentar dataset de teste, eventos de atualização, build bytes, INP lab/campo distinguidos, regressão e limiar para code-splitting sem escolher framework de antemão. | web.dev/vitals: https://web.dev/articles/vitals; LUX-070..073 |
| LUX-RC-09 Tema entre abas | GUX-015; contrato de tema já existe no GRADIP | **Receita PreferenceControl**: assinatura de eventos de tema, sincronia de select sem loops, sistema e cross-tab na mesma origem; preservar design tokens locais. | GRADIP docs/THEME_IMPLEMENTATION.md; LUX-021 |

## C — Lacunas potenciais da própria norma (propostas sujeitas à análise humana)

### LUX-PROP-C01 — Compatibilidade e obsolescência de contratos públicos de componente

- **Motivação:** LUX-011/020 exigem APIs explícitas, mas não estabelecem regra de versionamento, mudança incompatível, depreciação e migração coordenada entre dezenas de aplicativos distintos. O inventário C-08/14/15 já demonstra assinaturas diferentes para comportamento próximo.
- **Evidência GRADIP:** helpers `button`/`card` com assinatura distinta em `render.js`, `grade-workflow-preview.js` e `auditoria-preview.js`. Não foi observada regressão em app real; é lacuna de governança prospectiva.
- **Alcance e impacto:** produtos com biblioteca compartilhada publicada para múltiplas equipes/repos; prevenção de ruptura cross-app.
- **Redação sugerida (candidata):** “**CONDICIONAL — Quando componentes públicos forem consumidos por múltiplos aplicativos ou repositórios, alterações de API devem declarar compatibilidade, plano de depreciação/migração e prova regressiva dos consumidores críticos antes de promoção.**”
- **Referências:** princípios de versionamento semântico https://semver.org/; LUX-014 e LUX-020. Precisará ser reconciliada com PROVENANCE e gates existentes; não criar gate sem decisão.

### LUX-PROP-C02 — Recuperação de falhas de runtime em plataformas compostas

- **Motivação:** LUX-004, LUX-072/073 e LUX-083 tratam previsibilidade, carregamento e erros, mas não exigem explicitamente isolar falha de um subaplicativo para não derrubar o shell, com telemetria segura e recuperação. `main.js` não possui boundary de erro por módulo identificado.
- **Evidência GRADIP:** um controlador invoca módulos sem capture/circuit-breaker de renderização; não foi provocada exceção em browser, logo **risco prospectivo**.
- **Alcance/impacto:** aplicável quando múltiplos apps independentes são montados numa SPA institucional.
- **Redação sugerida (candidata):** “**CONDICIONAL — Em shells que agregam subaplicativos independentes, exceções isoláveis devem preservar navegação e fornecer recuperação local, sem expor detalhes sensíveis; registrar erro sanitizado e teste de falha de um módulo.**”
- **Referências:** LUX-004/083 e OWASP Logging Cheat Sheet https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html.
- **Risco da proposta:** talvez deva ser somente uma receita B sob LUX-004, não um novo ID normativo. Decisão do responsável na rodada metodológica.

## Delimitação decisória

Nenhuma destas sugestões foi escrita no Context. Nem toda divergência GRADIP justifica alterar norma universal; **B** deve ser preferência enquanto um requisito LUX existente cobre a intenção. **C** precisa de provas entre produtos e revisão humana em rodada independente.
