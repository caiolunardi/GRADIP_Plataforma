# Rodada 021 — F04 Auditoria aprovado; transição ao gate final P4

**Data:** 13/11/2026 (America/Sao_Paulo). **Branch:** `feat/p4-homologacao-ux-a11y-20261113`, PR #9 draft. **Revisão comprovada:** `6ed253e`. **Produção:** V3 anterior intocada, `*.gradip-usp.workers.dev`.

## Evidência real do PowerShell

- `git fetch origin` e `git merge --ff-only origin/feat/p4-homologacao-ux-a11y-20261113`: fast-forward até `6ed253e`.
- `npm test`: **85 executados, 85 PASS, 0 FAIL**.
- `npx playwright test -c playwright.p4.config.mjs --grep P4-F04 --reporter=list`: **1/1 PASS**. F04 executa o loop de Auditoria **320px/light e 480px/dark**, verifica `html/body.scrollWidth`, `window.scrollX`, `.aud-table-wrap` rolável e axe.
- Corrigida no código a causa medida do excesso: tabela de 670px expandia `html.scrollWidth` de 320 para 637px; o wrapper isolado reduzira em 317px. `contain:layout paint` no wrapper, mantendo `overflow-x:auto`, passou na execução real.
- Antes, F01/F02/F03/F05 haviam passado em Chromium da revisão anterior, mas **a bateria completa de 5 fixes ainda não foi refeita na `6ed253e`**.
- Não há log novo de builds dos três modos nem `test:p4:all` após a correção.

## Próximos passos e limites

1. Repetir `npm run test:p4:fix`; gate esperado 5/5.
2. Repetir builds `npm run build:aluno`, `build:servidores`, `build:laboratorio` (3/3).
3. Rodar `npm run test:p4:all` (285 casos esperados) e **depois** `npm run test:p4:report`; obter números reais do `RESUMO.md`. A matriz ainda pode identificar regressões em outras combinações.
4. Realizar testes manuais de zoom 200/400, tecnologia assistiva e eventuais demais gates definidos na P4. CFUX-015 (divulgação de dados de docentes) continua aberto.
5. Não integrar PR #9 nem publicar P4 sem aceite humano explícito. V3 institucional continua inalterada.

## Referências

`Contexto/ATUAL.md`, `Contexto/PENDENCIAS.md`, `Contexto/DECISOES.md`, `docs/frontend-p4/{VALIDACAO,REGISTRO_DE_ACHADOS,ROTEIRO_POWERSHELL}.md`.
