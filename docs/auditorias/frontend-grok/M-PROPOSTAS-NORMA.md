# M — Lacunas e propostas para a norma

**Nada aqui altera a norma Lunaris DEV.** São propostas para decisão versionada (LUX-114). Tipos: **A** = não conformidade do GRADIP (a norma já cobre; o produto falha) · **B** = lacuna de regra de construção (a norma exige o resultado, mas falta receita/contrato que diga *como*; previsto na "próxima rodada" da norma) · **C** = lacuna da própria norma (requisito ausente ou ambíguo).

## Tipo A — não conformidades do GRADIP (resumo; detalhes em ACHADOS.md)

| LUX | Achados |
|---|---|
| 002, 011, 012, 023 | GUX-004, GUX-012, GUX-014, GUX-021, GUX-044 |
| 004, 093 (erro de execução) | GUX-041 |
| 021 (tokens/CSS) | GUX-044 |
| 020, 100, 104 | GUX-020 |
| 030–033 | GUX-001, 002, 003, 004, 009, 010, 011, 012, 032, 034 |
| 041, 042, 043, 044 | GUX-003, 004, 026, 042 |
| 060, 062 (mudança de viewport) | GUX-043 |
| 050–055 | GUX-005, 006, 007, 040 |
| 062 | GUX-017 |
| 080, 082 | GUX-013, GUX-016 |
| 091, 093 | GUX-011, 022, 023, 034 |
| 103, 110, 111 | GUX-017, 028, 037 |

Total: 44 achados, todos tipo A por definição.

## Tipo B — receitas de construção que faltam

| ID | Lacuna | Motivação | Referência externa | Evidência GRADIP | Escopo | Impacto | Redação sugerida (receita) |
|---|---|---|---|---|---|---|---|
| NB-01 | Foco após re-render em SPA | LUX-032 exige "foco tratado em SPA", sem dizer o que fazer quando o conteúdo é recriado | WAI-ARIA APG, "Developing a Keyboard Interface"; WCAG 2.4.3 | GUX-001 (7 componentes) | Qualquer SPA que reescreve DOM | Alto | "Toda atualização que substitui o elemento focado deve restaurar o foco no controle equivalente (chave estável) ou movê-lo ao destino documentado; o destino de remoções é o item seguinte, o anterior ou a ação de adicionar." |
| NB-02 | Renderização segura por padrão | LUX-080 proíbe interpolar HTML não confiável, mas não define o mecanismo | OWASP DOM-based XSS Prevention Cheat Sheet; Trusted Types (W3C) | GUX-013, GUX-014 | Projetos sem framework | Alto | "Interpolação em templates de HTML escapa por padrão; HTML confiável só entra por API explícita e revisável; existe teste de contrato com payloads para cada fonte de dados." |
| NB-03 | Primitivas de interação mínimas | LUX-031/020 citam APG e contratos; faltam receitas para Dialog, Tabs, ToggleGroup, Toast, TableScroll | APG Dialog (Modal), Tabs; WCAG 4.1.3 | GUX-002, 004, 008, 012 | Todos os produtos | Alto | "Antes de criar diálogo, abas, mensagens de status ou tabela rolável, usar a receita da primitiva (semântica, teclado, foco, estados, testes)." |
| NB-04 | Indicador de natureza dos dados | LUX-110 diferencia protótipo × operacional, mas não por tela/dado | — (prática de governança) | GUX-016, GUX-017 | Protótipos com dados mistos | Médio | "Cada tela que mostre dados indica se são fictícios, reais não oficiais ou oficiais; o indicador é calculado com os dados exibidos e visível em todas as larguras." |
| NB-06 | Limite de erro na renderização | LUX-093 distingue estado de erro, mas não há receita para exceções do próprio frontend | MDN `window.onerror`/`unhandledrejection`; padrão "error boundary" | GUX-041 (tela anterior com URL nova após exceção) | Todos | Médio | "Cada ciclo de renderização tem limite de erro que exibe estado de falha acessível e coerente com a rota e registra o erro, sem expor detalhes internos (LUX-083)." |
| NB-07 | Organização de CSS em camadas | LUX-021 exige tokens e regras coerentes, sem receita de cascata | MDN `@layer`; stylelint | GUX-044 (42 seletores redefinidos, 22 `!important`, 82 cores literais) | Produtos com vários módulos | Médio | "CSS em camadas declaradas (base, tema, componentes, módulos); um seletor por arquivo de origem; cores apenas por tokens; lint em CI." |
| NB-05 | Harness mínimo de teste de frontend | LUX-100/104 exigem testes por risco, sem patamar mínimo | axe-core; Playwright | GUX-020 | Produtos com UI pública | Médio | "Produto com interface pública mantém, em CI: axe nas rotas principais e estados de modal, um teste de teclado por primitiva e testes de contrato de renderização." |

## Tipo C — lacunas da norma

| ID | Lacuna | Motivação | Referência externa | Evidência GRADIP | Escopo | Impacto | Redação sugerida |
|---|---|---|---|---|---|---|---|
| NC-01 | Título de página e anúncio de rota em SPA | Nenhum LUX cita título de página; LUX-041 fala em "página atual identificável" sem mencionar `document.title` | WCAG 2.4.2 | GUX-003 | SPAs | Alto | "**LUX-04x [OBRIGATÓRIO]** — Em aplicações de página única, cada rota define título próprio e a troca de rota é perceptível por tecnologia assistiva (foco no título principal ou anúncio)." |
| NC-02 | Movimento reduzido | A norma não menciona `prefers-reduced-motion`; o design system sim | WCAG 2.3.3 (AAA), MDN prefers-reduced-motion | GUX-039 | Todos | Baixo-médio | "**LUX-02x [RECOMENDADO]** — Animações e rolagens programáticas não essenciais respeitam a preferência de movimento reduzido, inclusive as disparadas por script." |
| NC-03 | Mensagens de status | LUX-054/072 tratam de honestidade do feedback, não de sua acessibilidade | WCAG 4.1.3 | GUX-008 | Todos | Médio | "**LUX-07x [OBRIGATÓRIO]** — Mensagens de status são expostas por região viva presente antes da mensagem; erros não dependem apenas de mensagens temporárias." |
| NC-04 | Cabeçalhos de segurança HTTP | LUX-080–083 cobrem DOM, autorização, dados e erros, mas não a camada de entrega | OWASP Secure Headers Project; MDN CSP | GUX-015 | Produtos publicados | Médio | "**LUX-08x [OBRIGATÓRIO quando publicado]** — A entrega define CSP compatível com a aplicação, proteção contra enquadramento, `nosniff` e política de referrer; exceções registradas (LUX-111)." |
| NC-05 | Reprodutibilidade do build de frontend | A norma e a ENGINEERING_BASELINE exigem proveniência, mas não citam lockfile/instalação determinística | npm docs (`npm ci`, package-lock) | GUX-019, GUX-037 | Todos | Médio | "**LUX-10x [OBRIGATÓRIO]** — O build é reproduzível a partir do SHA (lockfile versionado, instalação determinística), e cada publicação registra o SHA servido." |
| NC-06 | Estado de UI na URL | LUX-004/005 não tratam de recarregar/compartilhar visões | — (prática; History API) | GUX-036 | Consultas com filtros | Baixo | "**LUX-04x [RECOMENDADO]** — Filtros e visões que o usuário precise retomar ou compartilhar são representados na URL, sem dados pessoais (LUX-082)." |
| NC-07 | Pontuações automáticas | LUX-036/104 já dizem que ferramentas não provam conformidade; falta dizer como relatar pontuações | Documentação do Lighthouse (pesos de auditoria) | Lighthouse 96–100 com 6 regras axe violadas (I, H) | Relatórios | Baixo | "Relatórios não usam pontuação agregada (ex.: Lighthouse Accessibility) como evidência de conformidade; listam regras violadas, cobertura e o que não foi testado." |
