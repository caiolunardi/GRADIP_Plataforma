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
