# P5 — Mandato de revisão independente (para um segundo agente)

## Objetivo

Submeter a proposta P5 a revisão adversarial por um agente que não a escreveu. **Não fazer patches no produto ou na norma.** O revisor deve trabalhar com fontes pinadas e não confiar no resumo do autor.

## Entrada mínima

1. `GRADIP_Plataforma`, PR P5 draft e `docs/frontend-p5/*`.
2. `Context`, PR P5 draft, `lunaris-dev/v1/proposals/p5-lux-20261113/*`.
3. `Context@1bf1b6b/lunaris-dev/v1/FRONTEND_UX_STANDARD.md` e `OPERATIONS.md`.
4. `GRADIP_Plataforma` branch `chatgpt/p0-parecer-consolidado-frontend-ux-20261113`: `MATRIZ_CRUZADA_CFUX.md`, `BACKLOG_PRIORIZADO.md` e `LUNARIS_LUX_PROPOSTAS.md`.
5. `Sistemas_IPUSP_GoogleScript`: `UX_DESIGN_SYSTEM.md`, `UX_COMPONENT_RECIPES.md`, `THEME_IMPLEMENTATION.md`.
6. W3C WCAG 2.2 e APG; OWASP XSS/secure headers; SemVer (fontes oficiais).

## Perguntas obrigatórias

- Os 36 CFUX foram mantidos com seu **grau de prova original**? Há falso status de resolvido?
- RC-01–12 correspondem de fato à intenção LUX já existente, ou há requisito normativo inventado?
- A orientação de encoding é segura para URLs, atributos e HTML confiável?
- A documentação de diálogo/abas/toast espelha APG sem impor JS específico?
- A receita de tabela preserva acesso ao conteúdo e não generaliza `contain`?
- A matriz de risco distingue Chromium/axe/manual/AT/produção e não cria certificação?
- C01 é lacuna genuína da LUX? `frame-ancestors`, CSP, referrer e HSTS podem quebrar produtos conhecidos?
- C02 tem gatilho real? Redundância com LUX-011/014/020 justifica não ratificar?
- As receitas do design system GRADIP permaneceram específicas?
- Há inconsistências, links quebrados, decisões atribuídas sem fonte ou efeito retroativo?

## Saída esperada

| ID | Severidade | Fato/hipótese | Evidência fonte+linha/arquivo | Mudança recomendada | Estado |
|---|---|---|---|---|---|

Emitir parecer `APROVADO`, `APROVADO_COM_RESSALVAS` ou `REPROVADO` **da proposta editorial**, sem confundir com instalação no produto. Registrar limites e decisão humana pendente. Sem revisor real, manter ``P5-G08 PENDENTE`.
