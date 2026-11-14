# P5 — Validação documental e limitações

**Não criar a falsa equivalência:** leitura de arquivos GitHub e check estático em JS não são execução de `npm test`, verificação Playwright ou auditoria independente de outro produto. Esta P5 não altera código de frontend.

## Inspeções requeridas antes de submeter

1. **Baselines:** PR #9 merged em `main@32edc2e`, fechamento documental `c337c65`; Context base `1bf1b6b` e LUX vigente sem alteração.
2. **Cobertura:** 36 linhas CFUX 001–036 sem repetição; 12 seções `RC-01` a `RC-12`, com nenhuma renumeração da LUX.
3. **Cláusulas:** duas candidatas (`C01`, `C02`), estado `NÃO RATIFICADA`; diferença entre proposta e decisão explícita.
4. **Integridade:** arquivos propostos legíveis e referências relativas existentes na mesma branch; links externos apontam para domínios/documentos correspondentes.
5. **Escopo:** `GRADIP_Plataforma` diff exclusivamente documental e de contexto P5; `Context` diff apenas `lunaris-dev/v1/proposals/p5-lux-20261113`; nenhum `src`, token, norma, migration, Worker, `release.json` ou checker.
6. **Proveniência:** `P4@d5465e3` para testes Node/browser, GitHub para PR #9, P0 para hipóteses, W3C/OWASP para orientação, fontes de design do IPUSP para a identidade; não atribuir prova AT inexistente.
7. **Negativos:** as 12 receitas cobrem explicitamente pelo menos um caso negativo realista; não tornar condições genéricas em veto universal.
8. **Risco cruzado:** testar incompatibilidades de C01 com embed e roteamento, C02 com ausência de biblioteca distribuída; proposta condicional por contexto.

## Check estático documental concluído (13/11/2026; ferramenta GitHub conectada + JS V8)

**Escopo da checagem:** `Context@proposal/p5-lux-receitas-20261113` e `GRADIP@feat/p5-maturacao-lux-20261113` comparados com suas ``main` no momento da inspeção. **Não** foi execução de Node, Playwright, browser ou leitor de tela em P5 (nenhum código runtime mudou).

| Controle | Observado |
|---|---|
| Context proposta | **9 documentos**, todos dentro de `lunaris-dev/v1/proposals/p5-lux-20261113/`, branch 5 commits à frente/0 atrás naquele corte |
| GRADIP dossiê | **7 documentos**, todos dentro de `docs/frontend-p5/`, branch 3 commits à frente/0 atrás naquele corte |
| Cobertura RC | **12/12**, IDs 01–12 sem lacunas |
| Negativos RC | **12/12** descritos |
| Cobertura CFUX | **36/36**, IDs 001–036 sem lacunas |
| Candidatas | C01 e C02 presentes, estados não ratificados |
| Links internos relativos | **0 quebrados** na coleção de arquivos P5 |
| Cercas Markdown | **0 arquivos com bloco de código aberto** |
| Marcadores de escrita ``` | **0 remanescentes** |
| Escopo Git | **0 alterações runtime/Worker/banco/metodologia ratificada** |
| Context: `FRONTEND_UX_STANDARD.md` e `release.json` | Comparados byte-a-byte contra `main`: **iguais** |

**Limites:** validação sintática/editorial de arquivos; não comprova eficácia de uma receita em segundo produto, conformidade WCAG, nem aprovação normativa. As contagens de commits são **fotografia anterior às atualizações finais de contexto** e podem crescer documentalmente sem mudar escopo. Para revisão, inspecionar [ROTEIRO_REVISOR](ROTEIRO_REVISOR.md) e PRs vinculados. **Revisão independente: NAO_EXECUTADA.**

## Resultado de revisão e teste

- **Análise editorial:** prevista em `ANALISE_ADVERSARIAL.md` (autorrevisão, não independência).
- **Check estático:** registrar comandos/método exatos e observação no commit de validação; não inventar `PASS`.
- **Testes de runtime P5:** `NAO_APLICAVEL` — documentos e propostas, sem patch de produto.
- **Revisão independente:** `NAO_EXECUTADA`.
- **Piloto em segundo produto:** `NAO_EXECUTADO`.
- **Ratificação central:** `NAO_AUTORIZADA`.
- **Publicação:** `NAO_AUTORIZADA`.

## Se algo falhar

Registrar achado `P5-VAL-##`, arquivo/linha/reprodução, gravidade, contrato afetado e correção. Reexecutar validação documental e solicitar nova revisão. Nunca editar a norma ou “ajeitar” fonte do produto para maquiar um gate editorial.
