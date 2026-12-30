# Rodada 040 — Retomada do binding remoto P1

Em 16/11/2026, o responsável executou o roteiro do PR #20 em `e330bd6` no Windows PowerShell 5.1, com Node v24.18.0 e Wrangler 4.162.0. O preflight confirmou a conta e o banco descartável. A forma A aplicou 18 de 18 migrations com código 0. O retrato remoto coincidiu com o esquema e os dados iniciais da ferramenta e com o esquema do ensaio local. A cópia passou em `integrity_check` e apresentou zero violações de chave estrangeira.

O binding parou ao ler a saída da foto inicial. O Wrangler escreveu uma mensagem de abertura de sessão no mesmo stdout do resultado JSON, e `etapa.mjs` tentou interpretar o fluxo inteiro como um objeto. A parada ocorreu antes dos cenários de binding. O banco no estado das migrations serve de ponto de retomada. [Roteiro inicial](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e330bd670852d07a60c30ccbd8e6aca740276cd7/docs/banco/ensaios/p1-remoto/etapa.mjs#L375)

## Correção e verificação

A correção em `4a699d47e948b3c88bd511e364241c4c6c129d12` lê os relatos de cada ação, exige um resultado para foto, volta à foto e selo, e persiste só os registros JSONL das saídas de cenários, recusa e relógio. O ajuste está na branch `audit/p1-retomada-binding-20261116`, criada sobre o SHA usado na primeira execução. [Commit de retomada](https://github.com/caiolunardi/GRADIP_Plataforma/commit/4a699d47e948b3c88bd511e364241c4c6c129d12)

Reproduzi o erro com a mensagem de sessão fictícia depois do JSON. No código corrigido, o binding simulado concluiu foto, cenários, recusa, relógio, volta à foto e exportação com mensagens intercaladas. A recuperação simulada passou com mensagens antes e depois dos resultados do selo. Quatro controles rejeitaram ausência de foto, foto duplicada, ação incorreta e ausência de evidência JSONL. Os 32 controles da suite existente passaram. A retomada com o Wrangler na conta institucional é o teste do ajuste em execução real.

## Continuação pelo responsável

O checkout da retomada usa `4a699d47e948b3c88bd511e364241c4c6c129d12` e a mesma pasta de trabalho do primeiro ensaio. Use somente as etapas `binding,controles,medicoes,recuperacao`, que retomam o alvo registrado e conferem a conta, o nome e o UUID. A prova da recuperação precede a etapa de limpeza. O parecer final do P1 deve vincular as etapas iniciais a `e330bd6` e as etapas retomadas ao commit de correção.

```powershell
$baseP1 = Join-Path $env:LOCALAPPDATA 'GRADIP\P1-e330bd6'
$codigo = Join-Path $baseP1 'codigo'
$trabalho = Join-Path $baseP1 'ensaio'
$prova = Get-Content -LiteralPath (Join-Path $trabalho 'prova.json') -Raw | ConvertFrom-Json
$env:CLOUDFLARE_ACCOUNT_ID = $prova.conta_esperada

git -C $codigo fetch origin refs/heads/audit/p1-retomada-binding-20261116
if ($LASTEXITCODE -ne 0) { throw 'Falha ao buscar a correcao.' }
git -C $codigo switch --detach 4a699d47e948b3c88bd511e364241c4c6c129d12
if ($LASTEXITCODE -ne 0) { throw 'Falha ao abrir o commit corrigido.' }

& (Join-Path $codigo 'docs\banco\ensaios\p1-remoto\prova_remota.ps1') `
  -Modo Remoto -Trabalho $trabalho -ContaEsperada $env:CLOUDFLARE_ACCOUNT_ID `
  -G0 'P1 G0 registrado em canal reservado' -Etapas binding,controles,medicoes,recuperacao
```
