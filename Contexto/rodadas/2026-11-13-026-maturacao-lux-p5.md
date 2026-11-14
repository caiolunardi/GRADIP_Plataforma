
# Rodada 026 — P5 de maturação LUX: dossiê + proposta central isolados

**Data:** 13/11/2026, America/Sao_Paulo. **Mandato explícito:** “Esquece o banco de dados... Foque na P5. faça da melhor forma possível e não economize esforço”. Não envolver frente de banco.

## Cortes e fontes

- GRADIP `main@c337c65addbc0295c8cc09d0a6617023f114c6c7`, P4 PR #9 integrado; último código P4 realmente testado `d5465e3` (86/86 Node, 3/3 builds, 286/286 browser/axe) sem extrapolar para leitores de tela individuais.
- Context `main@1bf1b6b9c1e4c44f50dd2ee90133caa8e1a2be7c`, norma `FRONTEND_UX_STANDARD.md` ratificada DEC-003.
- P0 diagnóstica: `chatgpt/p0-parecer-consolidado-frontend-ux-20261113`, `MATRIZ_CRUZADA_CFUX.md` (36 grupos), `BACKLOG_PRIORIZADO.md` e `LUNARIS_LUX_PROPOSTAS.md`.
- Design IPUSP: `Sistemas_IPUSP_GoogleScript/docs/{UX_DESIGN_SYSTEM,UX_COMPONENT_RECIPES,THEME_IMPLEMENTATION}.md` (fonte local).
- Referências oficiais W3C WCAG2.2/APG, OWASP XSS/Secure Headers e SemVer 2.0; revisadas como fontes, não provas de produto.

## Entregas concretas

- **GRADIP PR #10 DRAFT:** [https://github.com/caiolunardi/GRADIP_Plataforma/pull/10](https://github.com/caiolunardi/GRADIP_Plataforma/pull/10); branch `feat/p5-maturacao-lux-20261113`; documentação `docs/frontend-p5` com 36 CFUX, fronteiras, provas, 15 riscos adversariais, critérios e roteiro de revisor.
- **Context PR #2 DRAFT:** [https://github.com/caiolunardi/Context/pull/2](https://github.com/caiolunardi/Context/pull/2); branch `proposal/p5-lux-receitas-20261113`; 12 receitas RC-01–12 com positivos/negativos, matriz por risco, ficha de componente, exemplos de provas, compatibilidade com GRADIP UI, análise C01/C02 e decisões de adoção.
- **Decisão técnica não normativa:** C01 forte mas condicional a HTTP/compatibilidade e evidência interproduto; C02 adiar até biblioteca efetivamente distribuída; receitas para interpretação da LUX vigente sem renumerar LUX.

## Verificação efetivamente executada

- Checagem JS V8 via conector GitHub de **9 arquivos Context e 7 arquivos GRADIP** em duas branches, 0 arquivos fora do escopo.
- 12/12 RC e 36/36 CFUX, 12/12 negativos; 0 links relativos quebrados; 0 fences Markdown desequilibradas; 0 placeholders de escrita.
- `FRONTEND_UX_STANDARD.md` e `release.json` Context verificados idênticos à `main`. Não se executaram testes de runtime P5, segundo produto, NVDA ou servidor HTTP.
- Em ambos os PRs **nenhum merge/deploy foi feito** na rodada. P4 permanece na `main`; Workers Cloudflare intocados.

## Riscos, limites e próximo gate

A autorrevisão é **do próprio executor**, não auditoria independente; receitas não são norma nova ratificada. Precisam de revisão por segundo agente, eventual piloto proporcional (ou dispensa), decisão humana editorial e autorizações específicas de integração e alteração normativa. Não copiar identidade IPUSP para outros produtos. Veja `docs/frontend-p5/GATES_E_DECISOES.md`, `VALIDACAO.md` e `ROTEIRO_REVISOR.md`.

**Veredito da rodada:** `P5_DOCUMENTAL_PREPARADA_PARA_REVISAO`, não `P5_RATIFICADA`, não `P5_PUBLICADA`.
