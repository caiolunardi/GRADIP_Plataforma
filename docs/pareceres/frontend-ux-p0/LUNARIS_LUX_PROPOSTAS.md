# Lacunas e proposta de evolução Lunaris DEV — NÃO ALTERAR CONTEXT NA P0

Referência única normativa: `Context@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`, `FRONTEND_UX_STANDARD.md`, DEC-003. Identidade GRADIP local: `Sistemas_IPUSP_GoogleScript/docs/UX_DESIGN_SYSTEM.md`. Esta P0 não aprova complementos, não muda release.json nem gates existentes.

## A. Problemas do GRADIP que já violam a intenção de requisitos LUX

| CFUX | Requisito vigente | Avaliação |
|---|---|---|
| 001–004 | LUX-030/031/032/042 | foco/SPA/Dialog/Tabs estão contemplados; implementar contratos e testes, não criar nova regra para exigir teclado |
| 005–008 | LUX-050/051/052/054, 022 | labels/hints/erros/feedback de simulação e mensagens acessíveis exigidos conforme aplicabilidade |
| 009–011 | LUX-031/032/033/063 | contraste e acesso a texto/rolagem já previstos |
| 012 | LUX-080 | evitar dados externos interpretados como HTML já exigido, antes de API |
| 013 | LUX-011/020/023/100 | componentes compartilhados e testes já exigidos |
| 015–016 | LUX-082/110/054 | política de dado real em beta e origem de dados; decisão de produto |
| 020–021 | LUX-004/093 | estados vazios e não encontrado; contrato técnico faltante |
| 032 | LUX-003/032 | redução de movimento de JS pode ser receita de implementação |
| 035 | LUX-004/093 | erro de render e recuperação cobertos em nível de objetivo |

**Regra metodológica:** produto não conforme ≠ norma incompleta. Critérios com prova insuficiente ou comportamento condicional não devem ser promovidos a regras universais.

## B. Receitas de construção exigidas para tornar LUX implementável (propostas, não aprovadas)

| ID proposta | Receita e escopo | Texto sugerido a submeter em P5 | Evidência/impacto | Referência |
|---|---|---|---|---|
| LUX-RC-P0-01 | renderização segura e encoding | “Todo valor de domínio não confiável é inserido no DOM por APIs seguras/escape contextual de texto, atributos e URLs; HTML confiável exige API explícita e prova negativa sintética.” | CFUX-012; 13 ocorrências de HTML cru em fixtures, risco alto antes de dados externos | OWASP XSS Prevention |
| LUX-RC-P0-02 | lifecycle SPA | “Em mudança de rota e subtree renderizada, atualizar título, destino de foco/anúncio e preservar estado/cursor/scroll conforme contrato; registrar alternativas para remoção e histórico.” | CFUX-001/003 e foco BODY em Chromium | W3C WCAG 2.4.2/2.4.3 |
| LUX-RC-P0-03 | Dialog | “Diálogo modal mantém Tab/Shift+Tab dentro dele, fundo não interativo, abertura/fechamento/ESC/foco/rolagem tratados, sem landmarks duplicados.” | CFUX-002 | WAI-ARIA APG Modal Dialog |
| LUX-RC-P0-04 | Tabs/ToggleGroup | “Usar role=tab apenas com tablist/tab/tabpanel, aria-controls, roving focus e setas; ações de filtro pressionáveis usam grupo de toggle sem fingir aba.” | CFUX-004 | WAI-ARIA APG Tabs |
| LUX-RC-P0-05 | Field+FormFeedback | “Metadados de label/required/hint/error/dirty são fonte de verdade, com associações aria; erro persistente e foco; texto de simulação nunca sugere protocolo real.” | CFUX-005/006/007 | WCAG 3.3, LUX-050 a 055 |
| LUX-RC-P0-06 | Toast/LiveRegion | “Região live existe na árvore acessível antes do texto, não deve ser a única forma de comunicar erro de campo; validar em leitor de tela.” | CFUX-008 (PROVÁVEL) | WCAG 4.1.3, LUX-022/036 |
| LUX-RC-P0-07 | Tabela e overflow | “Regiões de rolagem que recebem teclado têm foco, nome acessível, contexto de cabeçalhos/caption e solução de reflow proporcional; dados densos têm alternativa textual.” | CFUX-011/031 | WCAG 2.1.1, 1.4.10 |
| LUX-RC-P0-08 | EmptyState | “Distinguir base vazia, filtro sem resultado, não encontrado, erro e acesso negado; não gerar registro fictício oculto para disfarçar vazio.” | CFUX-020/021 | LUX-004/093 |
| LUX-RC-P0-09 | Build, evidência e release | “Instalação determinística/manifest de SHA e modo do portal; teste de smoke pós-publicação; erros sanitizados e rollback documentado.” | CFUX-018/035 | LUX-014/103, PROVENANCE |
| LUX-RC-P0-10 | CSS e tokens | “Arquivos por responsabilidade, tokens semânticos locais, exceções visuais documentadas e snapshots de dois temas antes de rearranjar cascata.” | CFUX-027/036 | LUX-021 e design system GRADIP |
| LUX-RC-P0-11 | Dados e origem em preview | “Distinguir fonte fictícia, prévia real não oficial e publicação oficial em cada estado de rota, com autorização de exposição e indicação equivalente no mobile.” | CFUX-015/016 | LUX-082/110 |
| LUX-RC-P0-12 | Provas de UX por risco | “Testar componente→página→jornada em navegador, teclado, axe e leitor de tela proporcional, deixando N/A e NAO_EXECUTADO explícitos; scores agregados não substituem critérios.” | Divergência Grok 96–100 no Lighthouse com axe violado | LUX-036/100–104 |

## C. Candidatas realmente normativas — avaliar apenas em P5

### LUX-NOVA-C01 — Entrega segura HTTP (condicional a interface publicada)

**Motivação:** LUX-080–083 descrevem DOM, autorização, minimização e mensagens de erro, mas não especificam camada de entrega HTTP (CSP, prevenção de framing, nosniff, políticas de referrer). **Evidência GRADIP:** headers dos dois Workers medidos no arquivo `09-cabecalhos-http-beta.txt` (13/11 10h35 BRT) sem os controles, sem exploração demonstrada. **Alcance:** aplicações web publicadas com superfície de ameaça. **Impacto:** prevenção e defesa em profundidade, mais disciplina de exceções.

**Redação candidata:** “CONDICIONAL — Interfaces web publicadas estabelecem política documentada de cabeçalhos de segurança aplicável à sua arquitetura, incluindo restrição de fontes de conteúdo, proteção contra enquadramento e políticas de transporte/referrer; ausências relevantes são justificadas e revisadas, com teste de resposta HTTP após implantação.”

**Referência:** [OWASP Secure Headers Project](https://owasp.org/www-project-secure-headers/) e [MDN Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP). **Limite:** evitar impor uma CSP universal inflexível a Workers e ao legado Apps Script; a viabilidade/escopo devem ser aprovados.

### LUX-NOVA-C02 — Compatibilidade de bibliotecas de componentes entre aplicativos (condicional)

**Motivação:** LUX-011/020 exigem contratos, mas não definem claramente versionamento/depreciação quando componentes de um mesmo produto são usados por múltiplos repositórios/equipes. **Evidência GRADIP:** contratos distintos `button/card` e duplicação de helpers nas features, ainda sem biblioteca distribuída (logo é caso prospectivo). **Alcance:** produtos com biblioteca compartilhada publicada separadamente. **Impacto:** evitar que atualização comum quebre diversos aplicativos institucionais.

**Redação candidata:** “CONDICIONAL — Biblioteca de componentes consumida independentemente por múltiplos aplicativos declara política de compatibilidade e depreciação, registra consumidores afetados e demonstra regressão compatível ou plano de migração antes da promoção.”

**Referência:** [Semantic Versioning](https://semver.org/) e LUX-014/020. **Limite:** se uma biblioteca não for publicada independentemente, provavelmente basta a receita B de contratos e regressão sem criar novo requisito normativo.

## Propostas reclassificadas como receitas, não normas novas obrigatórias

- **Título e anúncio SPA (NC-01 Grok):** deve entrar em `LUX-RC-P0-02`; LUX-032 já exige foco em SPA e LUX-041 exige contexto da página.
- **Redução de movimento (NC-02):** candidato de receita recomendada; WCAG 2.3.3 citado é AAA, não impor como novo AA sem decisão metodológica.
- **Status acessível (NC-03):** LUX-031/036/050/051/054/072 e WCAG 4.1.3 já dão objetivo; falta receita/teste, não novo ID universal de imediato.
- **Build reproduzível (NC-05):** ENGINEERING_BASELINE e PROVENANCE já cobrem integridade; especificar lockfile/npm ci como receita condicional à stack.
- **Filtros na URL (NC-06):** decisão funcional e de privacidade para consultas compartilháveis, não norma universal obrigatória.
- **Pontuação Lighthouse (NC-07):** LUX-006/036/103/104 já proíbem alegações sem prova; receita editorial de relatório, não nova norma.

## Processo legítimo de aprovação

As propostas A, B, C precisam de uma rodada metodológica separada após P0–P4. Qualquer promoção a Norma LUX exige redação revisada, referencial externo, motivação interprodutos, avaliação de impacto, decisão humana e commit no Context. **Nenhuma dessas mudanças foi realizada aqui.**
